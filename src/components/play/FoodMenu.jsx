"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { secureCall } from "@/lib/secure/client";
import { Notice, Spinner, cx, inr } from "./ui";
import { originalPhoto, photo } from "@/lib/photo";

export const MAX_FOOD_ITEMS = 20;

/** { itemId: qty } -> [{ id, qty }] for the API. */
export const foodItems = (cart) => Object.entries(cart).filter(([, qty]) => qty > 0).map(([id, qty]) => ({ id: Number(id), qty }));

/** The cafe's menu, or null while it loads and [] when there is none. */
export function useMenu(vendorId, enabled = true) {
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled || !vendorId) return undefined;
    let cancelled = false;
    secureCall("food.menu", { vendorId })
      .then((d) => !cancelled && setMenu(d.categories))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [vendorId, enabled]);
  return { menu, error };
}

export function Stepper({ value, onChange, min = 0, max = 20, label }) {
  const button = "flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white transition hover:border-white/50 disabled:opacity-30";
  return (
    <div className="flex shrink-0 items-center gap-2.5" role="group" aria-label={label}>
      <button type="button" className={button} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`Fewer: ${label}`}>
        <Minus className="h-3.5 w-3.5" aria-hidden />
      </button>
      <span className="w-5 text-center text-[15px] font-semibold tabular-nums text-white" aria-live="polite">{value}</span>
      <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`More: ${label}`}>
        <Plus className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}

export function FoodMenu({ menu, error, cart, onChange, className = "" }) {
  if (error) return <Notice>{error}</Notice>;
  if (!menu) return <Spinner label="Loading menu" />;
  if (!menu.length) return <p className="text-sm text-white/55">This cafe hasn&apos;t added a menu yet.</p>;
  const full = foodItems(cart).length >= MAX_FOOD_ITEMS;
  return (
    <div className={cx("space-y-5", className)}>
      {menu.map((category) => (
        <div key={category.id}>
          <p className="text-[13px] font-medium text-white/50">{category.name}</p>
          <ul className="mt-1 divide-y divide-white/[0.06]">
            {category.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                {item.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo(item.image, 320)} onError={originalPhoto(item.image)} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-snug text-white">{item.name}</p>
                  <p className="text-[13px] text-white/50">{inr(item.price)}</p>
                </div>
                <Stepper
                  label={item.name}
                  value={cart[item.id] || 0}
                  max={full && !cart[item.id] ? 0 : 20}
                  onChange={(qty) => onChange({ ...cart, [item.id]: qty })}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
