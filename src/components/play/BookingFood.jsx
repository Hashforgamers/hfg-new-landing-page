"use client";

import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { secureCall } from "@/lib/secure/client";
import { openRazorpay } from "@/lib/razorpay-client";
import { track } from "@/lib/analytics-client";
import { FoodMenu, foodItems, useMenu } from "./FoodMenu";
import { Button, Notice, inr } from "./ui";

/** Food for a booking the player already has: on the bill while playing, paid now before that. */
export default function BookingFood({ booking, onDone }) {
  const [open, setOpen] = useState(false);
  const [cart, setCart] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const { menu, error } = useMenu(booking.cafeId, open);
  const items = foodItems(cart);
  const prices = new Map((menu || []).flatMap((c) => c.items).map((i) => [i.id, i.price]));
  const total = items.reduce((sum, i) => sum + (prices.get(i.id) || 0) * i.qty, 0);
  const onBill = booking.foodOrder === "bill";

  async function order() {
    setMsg(null);
    setBusy(true);
    let paid = false;
    try {
      const args = { vendorId: booking.cafeId, bookingId: booking.ids[0], items };
      let res;
      if (onBill) res = await secureCall("food.addToBill", args);
      else {
        const { intent, checkout } = await secureCall("food.checkout", args);
        track("Razorpay Opened", { amount: total, flow: "booking_food" });
        const payment = await openRazorpay(checkout);
        if (payment.status !== "paid") {
          setMsg({ tone: "warn", text: "Payment was cancelled. You weren't charged." });
          return;
        }
        paid = true;
        res = await secureCall("food.confirmPayment", { intent, razorpay: { paymentId: payment.paymentId, orderId: payment.orderId, signature: payment.signature } });
      }
      setCart({});
      setMsg(res.status === "added"
        ? { tone: "success", text: onBill ? `Order placed. ${inr(res.total)} was added to your bill, pay at the cafe.` : "Paid and ordered. The cafe has it on your booking." }
        : { tone: "warn", text: res.message });
      onDone?.();
    } catch (err) {
      const lost = paid && !(err.status >= 400 && err.status < 500);
      setMsg(lost ? { tone: "warn", text: "Payment received, but we lost the connection. Check this booking in a minute before you order again." } : { tone: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[13px] font-semibold text-white hover:border-white/40">
        <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden /> Order food
      </button>
    );
  }
  return (
    <div className="w-full rounded-2xl border border-white/10 p-4">
      <p className="text-[15px] font-semibold text-white">Order food</p>
      <p className="mt-0.5 text-white/50">{onBill ? "Added to your bill. Pay at the cafe when you finish." : "Pay now and the cafe has it on your booking."}</p>
      <FoodMenu menu={menu} error={error} cart={cart} onChange={setCart} className="mt-4 max-h-[340px] overflow-y-auto pr-1" />
      {msg && <div className="mt-3"><Notice tone={msg.tone}>{msg.text}</Notice></div>}
      <div className="mt-4 flex gap-2">
        <Button size="sm" loading={busy} disabled={!items.length} onClick={order}>{onBill ? "Add to my bill" : "Pay"}{total > 0 ? ` · ${inr(total)}` : ""}</Button>
        <Button size="sm" variant="subtle" disabled={busy} onClick={() => setOpen(false)}>Close</Button>
      </div>
    </div>
  );
}
