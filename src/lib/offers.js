/* Marketplace offers as the store shows them. Shared by server and browser. */

/**
 * Offers from a catalogue row (GET /store/hash/products) that are still
 * running. `priceAfter` is the price of one item with the code. The backend
 * previews every offer on the full price, so it is left at 0 when an automatic
 * discount already lowers the price; the cart works out the combined total.
 */
export function liveOffers(offers, pricing, now = Date.now()) {
  const discounted = Number(pricing?.discount_amount) > 0;
  return (Array.isArray(offers) ? offers : [])
    .filter((o) => o?.code && Number(o.value) > 0 && !(o.ends_at && Date.parse(o.ends_at) <= now) && !(o.starts_at && Date.parse(o.starts_at) > now))
    .map((o) => ({
      code: String(o.code),
      automatic: Boolean(o.automatic),
      type: o.discount_type === "fixed" ? "fixed" : "percentage",
      value: Number(o.value),
      priceAfter: discounted || o.automatic ? 0 : Math.max(0, Number(o.price_after_discount) || 0),
      endsAt: o.ends_at || "",
    }));
}

/** The code offer worth most to a buyer of this product, or null. */
export function bestCode(offers) {
  const codes = (offers || []).filter((o) => !o.automatic);
  return codes.sort((a, b) => (a.priceAfter || Infinity) - (b.priceAfter || Infinity) || b.value - a.value)[0] || null;
}

/** One entry per live offer across the catalogue, codes first, with how much of the store it covers. */
export function storeOffers(products) {
  const byCode = new Map();
  for (const p of products) {
    for (const o of p.offers || []) {
      const entry = byCode.get(o.code) || { ...o, priceAfter: 0, count: 0 };
      entry.count += 1;
      byCode.set(o.code, entry);
    }
  }
  return [...byCode.values()]
    .map((o) => ({ ...o, everything: o.count === products.length }))
    .sort((a, b) => Number(a.automatic) - Number(b.automatic) || b.count - a.count);
}

export const offerLabel = (o) => (o.type === "fixed" ? `₹${o.value.toLocaleString("en-IN")} off` : `${o.value}% off`);

export function offerEnds(o) {
  if (!o.endsAt) return "";
  return `Ends ${new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(o.endsAt))}`;
}
