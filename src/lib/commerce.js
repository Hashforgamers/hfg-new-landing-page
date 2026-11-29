import { trackCommerce } from "@/lib/analytics";

/*
 * GA4 recommended e-commerce events for the website's booking, marketplace and pass
 * flows (view_item_list, view_item, add_to_cart, view_cart, begin_checkout,
 * add_payment_info, purchase, search, login, sign_up). These fill GA's Monetization
 * reports, purchase journey and checkout funnel, and are the events to mark as key
 * events. They are sent to GA4 and the Meta Pixel only, not to the gateway, so the
 * Title Case funnel events in analytics-client.js stay unchanged.
 * Never put names, phones or emails in params.
 */

const CURRENCY = "INR";
const money = (n) => (Number.isFinite(Number(n)) ? Math.round(Number(n) * 100) / 100 : 0);
const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ""));

/** A gaming cafe booking as a GA item. One unit = one slot. */
export function cafeItem(cafe, { console: consoleName, slots = 1, price, index } = {}) {
  return clean({
    item_id: `cafe_${cafe?.id ?? cafe?.vendorId ?? "unknown"}`,
    item_name: cafe?.name || "Gaming cafe",
    item_brand: "Hash",
    item_category: "Cafe booking",
    item_category2: cafe?.area,
    item_variant: consoleName,
    price: price === undefined ? undefined : money(price),
    quantity: slots,
    index,
  });
}

/** A marketplace product (card or detail) as a GA item. */
export function productItem(p, { variant, price, quantity = 1, index } = {}) {
  return clean({
    item_id: String(p?.id ?? p?.productId ?? "unknown"),
    item_name: p?.title || "Product",
    item_brand: p?.brand || p?.vendorName,
    item_category: "Marketplace",
    item_category2: p?.category,
    item_variant: variant,
    price: money(price ?? p?.price ?? p?.unitPrice),
    quantity,
    index,
  });
}

/** A Hash pass as a GA item. */
export function passItem(pass) {
  return clean({
    item_id: `pass_${pass?.id ?? "unknown"}`,
    item_name: pass?.name || "Hash pass",
    item_brand: "Hash",
    item_category: "Pass",
    item_category2: pass?.scope,
    price: money(pass?.price),
    quantity: 1,
  });
}

const valueOf = (items) => money(items.reduce((sum, i) => sum + (i.price || 0) * (i.quantity || 1), 0));

export function viewItemList(listId, listName, items) {
  if (!items.length) return;
  trackCommerce("view_item_list", { item_list_id: listId, item_list_name: listName, items: items.slice(0, 50) });
}

export function selectItem(listId, listName, item) {
  trackCommerce("select_item", { item_list_id: listId, item_list_name: listName, items: [item] });
}

export function viewItem(item, flow) {
  trackCommerce("view_item", { currency: CURRENCY, value: valueOf([item]), flow, items: [item] });
}

export function addToCart(item, flow) {
  trackCommerce("add_to_cart", { currency: CURRENCY, value: valueOf([item]), flow, items: [item] });
}

export function viewCart(items, value, flow = "marketplace") {
  trackCommerce("view_cart", { currency: CURRENCY, value: money(value ?? valueOf(items)), flow, items });
}

export function beginCheckout(items, value, flow) {
  trackCommerce("begin_checkout", { currency: CURRENCY, value: money(value ?? valueOf(items)), flow, items });
}

export function addPaymentInfo(items, value, paymentType, flow) {
  trackCommerce("add_payment_info", { currency: CURRENCY, value: money(value ?? valueOf(items)), payment_type: paymentType, flow, items });
}

/** GA de-duplicates purchases by transaction_id, so a retry or reload never counts twice. */
export function purchase({ transactionId, items, value, paymentType, flow, currency = CURRENCY }) {
  trackCommerce("purchase", clean({
    transaction_id: String(transactionId),
    currency: String(currency || CURRENCY).toUpperCase(),
    value: money(value ?? valueOf(items)),
    payment_type: paymentType,
    flow,
    items,
  }));
}

export function search(term, flow, results) {
  // Drop anything that looks like a phone number or email: GA must not receive PII.
  const q = String(term || "").replace(/\S+@\S+/g, "").replace(/\d{7,}/g, "").trim().slice(0, 60);
  if (q) trackCommerce("search", { search_term: q, flow, results });
}

export function login(method) {
  trackCommerce("login", { method });
}

export function signUp(method) {
  trackCommerce("sign_up", { method });
}
