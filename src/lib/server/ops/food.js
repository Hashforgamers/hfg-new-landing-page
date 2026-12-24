import "server-only";
import { upstream, UpstreamError } from "@/lib/server/upstream";
import { v, ValidationError } from "@/lib/server/validate";
import { openIntent, sealIntent } from "@/lib/secure/server-crypto";
import { claimOnce } from "@/lib/secure/store";
import { log } from "@/lib/secure/http";
import { hfgToken } from "@/lib/server/hfg-token";
import { cached, parseFood, parseRazorpay, razorpayCheckout } from "./booking";

/*
 * Cafe food, as in the app's BookingFoodOrderService: with a new booking (see
 * booking.create), on the bill of a running session, or paid now for an
 * upcoming booking. hfg-booking checks that the booking is the player's own.
 */

async function loadMenu(vendorId, requestId) {
  return cached(`menu:${vendorId}`, 60_000, async () => {
    const { data } = await upstream("userOnboard", `/api/vendor/${vendorId}/extraService`, { requestId, timeoutMs: 8000 });
    return (data?.categories || [])
      .map((c) => ({
        id: Number(c.id),
        name: String(c.name || "Menu"),
        items: (c.menus || [])
          .filter((m) => Number(m.price) > 0)
          .map((m) => ({
            id: Number(m.id),
            name: String(m.name || "Item"),
            price: Number(m.price),
            description: String(m.description || "").slice(0, 160),
            image: String(m.image_url || "").startsWith("https://") ? m.image_url : "",
          })),
      }))
      .filter((c) => c.items.length);
  });
}

function addMeals(ctx, bookingId, items, payNow) {
  return upstream("booking", `/api/booking/${bookingId}/add-meals`, {
    method: "POST",
    token: hfgToken(ctx),
    requestId: ctx.requestId,
    timeoutMs: 30000,
    body: {
      meals: items.map((i) => ({ menu_item_id: i.id, quantity: i.qty })),
      settle_on_release: !payNow,
      mode_of_payment: payNow ? "payment_gateway" : "pending",
    },
  });
}

export const foodOps = {
  "food.menu": {
    auth: "none",
    limit: { perIp: 90 },
    async run(ctx, args) {
      return { categories: await loadMenu(v.int(args.vendorId, "vendorId"), ctx.requestId) };
    },
  },

  /** Running session: the food goes on its bill and is paid at the cafe. */
  "food.addToBill": {
    auth: "user",
    limit: { perIp: 20, perUser: 10 },
    async run(ctx, args) {
      const bookingId = v.int(args.bookingId, "bookingId");
      const items = parseFood(args.items, { required: true });
      const { data } = await addMeals(ctx, bookingId, items, false);
      ctx.track("Booking Meal Added", { booking_id: bookingId, flow: "live_session", amount: Number(data?.total_meals_cost || 0) });
      return { status: "added", total: Number(data?.total_meals_cost || 0) };
    },
  },

  /** Upcoming booking: open a Razorpay order for the menu's prices. */
  "food.checkout": {
    auth: "user",
    limit: { perIp: 15, perUser: 10 },
    async run(ctx, args) {
      const vendorId = v.int(args.vendorId, "vendorId");
      const bookingId = v.int(args.bookingId, "bookingId");
      const items = parseFood(args.items, { required: true });
      const menu = new Map((await loadMenu(vendorId, ctx.requestId)).flatMap((c) => c.items).map((i) => [i.id, i]));
      if (items.some((i) => !menu.has(i.id))) throw new ValidationError("The menu changed. Please pick your food again.");
      const amount = Math.round(items.reduce((sum, i) => sum + menu.get(i.id).price * i.qty, 0) * 100);
      // The receipt names the booking, as the app sends it.
      const { data: order } = await upstream("booking", "/api/create_order", {
        method: "POST",
        token: hfgToken(ctx),
        requestId: ctx.requestId,
        body: { amount, currency: "INR", receipt: `meal_${bookingId}_${Date.now()}` },
      });
      if (!order?.id || Number(order.amount) !== amount) throw new UpstreamError(502, "Payment could not be started. Please try again.");
      return {
        intent: sealIntent({ kind: "food", uid: ctx.session.uid, bookingId, items, orderId: order.id, amount, exp: Math.floor(Date.now() / 1000) + 20 * 60 }),
        total: amount / 100,
        checkout: razorpayCheckout(ctx, order, "Food for your booking"),
      };
    },
  },

  "food.confirmPayment": {
    auth: "user",
    limit: { perIp: 20, perUser: 10 },
    async run(ctx, args) {
      const intent = openIntent(v.str(args.intent, "intent", { max: 4000 }));
      if (!intent || intent.kind !== "food" || intent.uid !== ctx.session.uid || intent.exp < Math.floor(Date.now() / 1000)) {
        throw Object.assign(new Error("This checkout has expired. Please try again."), { status: 409 });
      }
      const { paymentId, orderId, signature } = parseRazorpay(args, intent.orderId);
      if (!(await claimOnce(`food:${orderId}`, 90))) {
        throw Object.assign(new Error("We're already adding this order. Check My bookings in a moment."), { status: 409 });
      }
      await upstream("booking", "/api/capture_payment", {
        method: "POST",
        token: hfgToken(ctx),
        requestId: ctx.requestId,
        body: { razorpay_payment_id: paymentId, razorpay_order_id: orderId, razorpay_signature: signature },
      });
      try {
        await addMeals(ctx, intent.bookingId, intent.items, true);
      } catch (error) {
        log("error", "food.add_after_capture_failed", { requestId: ctx.requestId, status: error.status });
        return {
          status: "needs_attention",
          message: `Payment received, but we couldn't confirm the food yet. Check this booking in a minute. If it isn't there, Hash support will refund you. Payment ID: ${paymentId}`,
        };
      }
      ctx.track("Booking Meal Added", { booking_id: intent.bookingId, flow: "upcoming_session", amount: intent.amount / 100 });
      return { status: "added", total: intent.amount / 100 };
    },
  },
};
