import "server-only";
import { upstream, UpstreamError } from "@/lib/server/upstream";
import { istToday, v, ValidationError } from "@/lib/server/validate";
import { openIntent, sealIntent } from "@/lib/secure/server-crypto";
import { claimOnce } from "@/lib/secure/store";
import { log } from "@/lib/secure/http";
import { socialLinks } from "@/lib/socials";
import { hfgToken } from "@/lib/server/hfg-token";

/* ---------------------------------------------------------------- cache */
// Per server instance. Each instance keeps its own copy, so a short TTL keeps
// instances from disagreeing for long (one showing old photos, the next new ones).
const cache = new Map();
const inflight = new Map();
export async function cached(key, ttlMs, loader) {
  const hitEntry = cache.get(key);
  if (hitEntry && hitEntry.exp > Date.now()) return hitEntry.value;
  if (inflight.has(key)) return inflight.get(key);
  const pending = (async () => {
    try {
      const value = await loader();
      cache.set(key, { value, exp: Date.now() + ttlMs });
      if (cache.size > 500) cache.delete(cache.keys().next().value);
      return value;
    } catch (error) {
      // Upstream hiccup: keep serving the last good copy rather than an empty page.
      if (hitEntry) return hitEntry.value;
      throw error;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, pending);
  return pending;
}

/* ------------------------------------------------------- sanitisers */
// The vendor listing endpoint also returns owner names, emails and phone
// numbers. The public website only ever receives what a player needs.
// Vendor apps store amenity keys ("air_conditioner", "seating_area"): show them as words.
const AMENITY_NAMES = {
  ac: "Air conditioning", air_conditioner: "Air conditioning", air_conditioning: "Air conditioning", wifi: "Wi-Fi", wi_fi: "Wi-Fi",
  "24/7": "Open 24/7", "24x7": "Open 24/7", seating_area: "Lounge seating", sound_system: "Sound system", washroom: "Washroom",
  parking: "Parking", snacks: "Snacks", food: "Food", beverages: "Drinks", drinks: "Drinks", cctv: "CCTV", power_backup: "Power backup",
};
function amenityLabel(name) {
  const raw = String(name || "").trim();
  if (!raw) return "";
  const key = raw.toLowerCase().replace(/[\s-]+/g, "_");
  if (AMENITY_NAMES[key]) return AMENITY_NAMES[key];
  if (/^[A-Z0-9\s]+$/.test(raw) && raw.length <= 4) return raw;
  const words = raw.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * "Borivali, Maharashtra" rather than the whole street address: the locality is
 * the last part of addressLine2 ("off Lokmanya Tilak Road, Sundar Nagar, Borivali"),
 * followed by the city when the vendor saved one, else the state.
 */
function shortArea(address) {
  const parts = String(address.addressLine2 || "").split(",").map((x) => x.trim()).filter(Boolean);
  const locality = parts[parts.length - 1] || "";
  const region = String(address.city || address.state || "").trim();
  return [locality, region.toLowerCase() === locality.toLowerCase() ? "" : region].filter(Boolean).join(", ");
}

// Older gallery rows can point at one shared Cloudinary file under different
// version URLs, so the same photo would show twice. Keep one URL per file.
function galleryUrls(images) {
  const seen = new Set();
  const out = [];
  for (const img of images || []) {
    const url = img?.url;
    if (typeof url !== "string" || !url.startsWith("https://")) continue;
    const key = img.public_id || url.replace(/\/v\d+\//, "/").replace(/\.[a-z0-9]+$/i, "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(url);
    if (out.length === 8) break;
  }
  return out;
}

export function publicCafe(raw) {
  const address = raw.address || {};
  return {
    id: raw.vendor_id,
    name: raw.cafe_name || raw.display_name || "Gaming cafe",
    area: shortArea(address),
    addressLine: [address.addressLine1, address.addressLine2].filter(Boolean).join(", "),
    pincode: address.pincode || "",
    state: address.state || "",
    lat: Number(address.latitude) || null,
    lng: Number(address.longitude) || null,
    opens: raw.opening_time || null,
    closes: raw.closing_time || null,
    // The day it stays closed, so a cached page can't carry it into the next one.
    closedOn: raw.closed_today ? istToday() : null,
    games: [...new Set((raw.games || []).map((g) => String(g || "").trim()).filter(Boolean))].slice(0, 40),
    amenities: [...new Set((raw.amenities || []).filter((a) => a.available).map((a) => amenityLabel(a.name)).filter(Boolean))].slice(0, 12),
    images: galleryUrls(raw.images),
    about: String(raw.about || "").slice(0, 400),
    social: socialLinks(raw.social_links),
    payAtCafe: Boolean(raw.accepted_payment_methods?.pay_in_cafe),
    hashPass: Boolean(raw.accepted_payment_methods?.hash_global_pass),
    cafePass: Boolean(raw.accepted_payment_methods?.cafe_specific_pass),
  };
}

/**
 * What this cafe accepts, as set in the cafe dashboard. Reads hfg-booking's
 * /api/vendor/:id/payment-methods (the shared contract the dashboard writes);
 * falls back to the vendor listing's flags when that is unavailable or empty.
 */
export async function cafePayments(vendorId, requestId, cafe) {
  const fallback = {
    online: true,
    wallet: true,
    payAtCafe: Boolean(cafe?.payAtCafe),
    hashPass: Boolean(cafe?.hashPass),
    cafePass: Boolean(cafe?.cafePass),
    source: "listing",
  };
  try {
    const data = await cached(`paymethods:${vendorId}`, 60_000, async () => {
      const { data } = await upstream("booking", `/api/vendor/${vendorId}/payment-methods`, { requestId, timeoutMs: 6000 });
      return data || {};
    });
    const on = new Set(Array.isArray(data.enabled_payment_methods) ? data.enabled_payment_methods : []);
    if (!on.size) return fallback;
    return {
      online: on.has("payment_gateway"),
      wallet: on.has("hash_wallet"),
      payAtCafe: on.has("pay_at_cafe"),
      hashPass: on.has("hash_global_pass"),
      cafePass: on.has("cafe_specific_pass"),
      source: "dashboard",
    };
  } catch {
    return fallback;
  }
}

function methodAllowed(payments, method, pass) {
  if (method === "online") return payments.online;
  if (method === "wallet") return payments.wallet;
  if (method === "pay_at_cafe") return payments.payAtCafe;
  if (method === "pass") return pass?.vendor_id == null ? payments.hashPass : payments.cafePass;
  return false;
}

function toCompactDate(isoDate) {
  return isoDate.replaceAll("-", "");
}

/** What the app sends for a squad. A PC squad takes one PC each; on a console the friends share it. */
function squadBody(players) {
  return players > 1 ? { squad_details: { enabled: true, player_count: players, members: [] } } : {};
}

async function quote({ vendorId, gameId, date, slotIds, players, food }, requestId) {
  // Server-side price: the browser never tells us what to charge. Client
  // controlled fields such as waive_off_amount are deliberately not forwarded.
  const { data } = await upstream("booking", "/api/bookings/pricing-preview", {
    method: "POST",
    body: {
      vendor_id: vendorId,
      game_id: gameId,
      book_date: date,
      slot_id: slotIds,
      ...squadBody(players),
      ...(food.length ? { selected_meals: food.map((f) => ({ menu_item_id: f.id, quantity: f.qty })) } : {}),
    },
    requestId,
  });
  if (!data?.success) {
    const e = new Error(data?.message || "Pricing is unavailable for these slots.");
    e.status = 409;
    throw e;
  }
  const breakdown = (data.slot_breakdown || []).map((s) => ({
    slotId: s.slot_id,
    start: s.start_time,
    end: s.end_time,
    amount: s.slot_base_price ?? s.slot_final_amount,
    canBook: s.can_book !== false,
  }));
  const final = Number(data.pricing_engine?.final_amount || 0);
  return {
    gameName: data.matched_game_name,
    gameId: data.matched_game_id,
    breakdown,
    subtotal: Number(data.pricing_engine?.slot_base_total || 0),
    discount: Number(data.pricing_engine?.squad_discount_amount || 0),
    controllers: Number(data.pricing_engine?.extra_controller_total || 0),
    foodTotal: Number(data.pricing_engine?.meals_total || 0),
    players,
    appFee: Number(data.pricing_engine?.app_fee_amount || 0),
    total: Math.round(final * 100) / 100,
    allBookable: breakdown.length === slotIds.length && breakdown.every((s) => s.canBook),
  };
}

/** [{ id, qty }] picked from the cafe's menu. Prices always come from the backend. */
export function parseFood(value, { required = false } = {}) {
  if (value == null && !required) return [];
  if (!Array.isArray(value) || value.length > 20 || (required && !value.length)) throw new ValidationError("Pick at least one item.");
  const items = value.map((f) => ({ id: v.int(v.object(f, "food").id, "food"), qty: v.int(f.qty, "quantity", { max: 20 }) }));
  if (new Set(items.map((f) => f.id)).size !== items.length) throw new ValidationError("food has duplicates");
  return items;
}

function parseBookingArgs(args) {
  return {
    vendorId: v.int(args.vendorId, "vendorId"),
    gameId: v.int(args.gameId, "gameId"),
    date: v.bookDate(args.date),
    slotIds: v.intList(args.slotIds, "slotIds", { maxItems: 12 }),
    players: args.players == null ? 1 : v.int(args.players, "players", { max: 20 }),
    food: parseFood(args.food),
  };
}

async function releaseBookings(bookingMap, date, requestId) {
  const bookings = Object.entries(bookingMap).map(([bookingId, slotId]) => ({
    booking_id: Number(bookingId),
    slot_id: Number(slotId),
    book_date: date,
  }));
  if (!bookings.length) return;
  try {
    await upstream("booking", "/api/release_slot", { method: "POST", body: { bookings }, requestId });
  } catch (error) {
    log("warn", "booking.release_failed", { requestId, status: error.status });
  }
}

const CONFIRM_TRIES = 2;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function confirm(ctx, { bookingIds, paymentMode, paymentId, orderId, date, userPassId, players = 1, food = [] }, requestId) {
  // Same body as HFG-frontend remote_repo.confirmBooking (+ razorpay_order_id,
  // which the backend accepts and uses to bind the payment to this order).
  // book_date is the booked day, as the app sends it (the pass validity check uses it).
  const body = {
    booking_id: bookingIds,
    payment_id: paymentId,
    book_date: date || istToday(),
    payment_mode: paymentMode,
    use_pass: Boolean(userPassId),
    user_pass_id: userPassId || null,
    ...squadBody(players),
    ...(food.length ? { extra_services: food.map((f) => ({ item_id: f.id, quantity: f.qty })) } : {}),
  };
  if (orderId) body.razorpay_order_id = orderId;
  // The backend answers a repeat of a finished confirm with its result, so a
  // lost reply is worth one more try. It never books or charges twice.
  for (let attempt = 1; ; attempt++) {
    try {
      const { data } = await upstream("booking", "/api/bookings/confirm", {
        method: "POST",
        body,
        token: hfgToken(ctx),
        requestId,
        timeoutMs: 20000,
      });
      return data;
    } catch (error) {
      if (attempt >= CONFIRM_TRIES || !(error instanceof UpstreamError) || error.status < 500) throw error;
      await pause(1000);
    }
  }
}

/** The Razorpay window's settings for an order of the backend. */
export function razorpayCheckout(ctx, order, description) {
  return {
    key: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "",
    orderId: order.id,
    amount: order.amount,
    currency: "INR",
    name: "Hash For Gamers",
    description,
    prefill: { name: ctx.session.name || "", email: ctx.session.email || "", contact: ctx.session.phone || "" },
  };
}

export function parseRazorpay(args, expectedOrderId) {
  const rp = v.object(args.razorpay, "razorpay");
  const paid = {
    paymentId: v.str(rp.paymentId, "paymentId", { max: 40, pattern: /^pay_[A-Za-z0-9]+$/ }),
    orderId: v.str(rp.orderId, "orderId", { max: 40, pattern: /^order_[A-Za-z0-9]+$/ }),
    signature: v.str(rp.signature, "signature", { max: 128, pattern: /^[a-f0-9]{64}$/ }),
  };
  if (paid.orderId !== expectedOrderId) throw new ValidationError("Payment does not match this checkout.");
  return paid;
}

function intentFor(ctx, intent) {
  const data = openIntent(v.str(intent, "intent", { max: 4000 }));
  const now = Math.floor(Date.now() / 1000);
  if (!data || data.kind !== "booking" || data.uid !== ctx.session.uid || data.exp < now) {
    const e = new Error("This checkout has expired. Please pick your slots again.");
    e.status = 409;
    throw e;
  }
  return data;
}

/** No clear answer from the backend: the wallet may or may not have been charged. */
function unclear(bookingIds) {
  return {
    status: "needs_attention",
    message: "We couldn't confirm this yet. Check My bookings in a minute before you book again.",
    bookingIds,
  };
}

/* ------------------------------------------------------------- ops */
/* ------------------------------------------------------- catalogue */
/** Public cafe list, shared by the encrypted API and the server-rendered pages. */
export async function loadCafes(requestId) {
  return cached("cafes", 60_000, async () => {
    const { data } = await upstream("vendor", "/api/vendor/getAllGamingCafe", { requestId, timeoutMs: 30000 });
    return (data?.vendors || []).filter((c) => String(c.status || "").toLowerCase() !== "inactive").map(publicCafe);
  });
}

/** How many can play together on one booking of this console; 1 when it takes no squads. */
function squadLimit(c, rules) {
  if (!c.supports_multiplayer) return 1;
  const perPlayer = c.input_mode === "keyboard_mouse" || c.family === "computer" || c.console_slug === "pc";
  if (!perPlayer) return Math.max(1, Number(c.default_capacity) || 1);
  return Math.max(1, Math.min(Number(rules?.pc?.max_players) || 10, Number(c.inventory_count) || 1));
}

/** One cafe plus its bookable consoles and per-slot prices, or null. */
export async function loadCafeDetail(vendorId, requestId) {
  const [cafes, games, squadRules, appOffer] = await Promise.all([
    loadCafes(requestId),
    cached(`games:${vendorId}`, 60_000, async () => {
      const { data } = await upstream("booking", `/api/games/vendor/${vendorId}`, { requestId });
      return data || {};
    }),
    // Only the PC squad size comes from here: without it the default applies.
    cached(`squad:${vendorId}`, 300_000, async () => {
      const { data } = await upstream("booking", `/api/vendor/${vendorId}/squad-pricing-policy`, { requestId, timeoutMs: 6000 });
      return data?.platform_rules || {};
    }).catch(() => ({})),
    // Money off when booking in the Hash app or here. Slot prices and quotes already include it.
    cached(`app-offer:${vendorId}`, 60_000, async () => {
      const { data } = await upstream("booking", `/api/vendor/${vendorId}/app-offers/live`, { requestId, timeoutMs: 6000 });
      const offer = data?.offer;
      // A backend that sends no prices still charges the website in full: announce nothing.
      if (!offer?.prices) return null;
      const prices = Object.fromEntries(offer.prices.map((d) => [d.game_id, { regular: Number(d.price), offer: Number(d.offer_price) }]));
      return { percentOff: Number(offer.percent_off), endsAt: offer.ends_at, prices };
    }).catch(() => null),
  ]);
  const cafe = cafes.find((c) => c.id === vendorId);
  if (!cafe) return null;
  // The cached copy can outlive the offer.
  const offerLive = appOffer && new Date(`${appOffer.endsAt}+05:30`) > new Date();
  const consoles = (games.console_types || [])
    .filter((c) => c.bookable && c.available_game_id)
    .map((c) => {
      const game = (games.games || []).find((g) => g.id === c.available_game_id) || {};
      return {
        gameId: c.available_game_id,
        name: c.console_display_name,
        family: c.family,
        icon: c.icon,
        units: c.inventory_count,
        pricePerSlot: Number(game.single_slot_price || 0),
        maxPlayers: squadLimit(c, squadRules),
        // A PC squad needs a free PC each; on a console everyone shares one.
        stationEach: c.input_mode === "keyboard_mouse" || c.family === "computer" || c.console_slug === "pc",
      };
    });
  // Older vendors without a console catalog still expose plain games.
  if (!consoles.length) {
    for (const g of games.games || []) {
      consoles.push({ gameId: g.id, name: g.game_name, family: "other", units: g.total_slots, pricePerSlot: Number(g.single_slot_price || 0), maxPlayers: 1, stationEach: false });
    }
  }
  return { cafe, consoles, openToday: games.shop_open !== false, appOffer: offerLive ? appOffer : null };
}

export const bookingOps = {
  "cafes.list": {
    auth: "none",
    limit: { perIp: 60 },
    async run(ctx) {
      return { cafes: await loadCafes(ctx.requestId) };
    },
  },

  "cafes.detail": {
    auth: "none",
    limit: { perIp: 90 },
    async run(ctx, args) {
      const vendorId = v.int(args.vendorId, "vendorId");
      const detail = await loadCafeDetail(vendorId, ctx.requestId);
      if (!detail) {
        const e = new Error("This cafe is not taking web bookings right now.");
        e.status = 404;
        throw e;
      }
      ctx.track("Gaming Cafe Viewed", { cafe_id: vendorId });
      return detail;
    },
  },

  "cafes.payments": {
    auth: "none",
    limit: { perIp: 90 },
    async run(ctx, args) {
      const vendorId = v.int(args.vendorId, "vendorId");
      const cafe = (await loadCafes(ctx.requestId)).find((c) => c.id === vendorId);
      const { source, ...methods } = await cafePayments(vendorId, ctx.requestId, cafe);
      return { methods, source };
    },
  },

  "slots.list": {
    auth: "none",
    limit: { perIp: 120 },
    async run(ctx, args) {
      const vendorId = v.int(args.vendorId, "vendorId");
      const gameId = v.int(args.gameId, "gameId");
      const date = v.bookDate(args.date);
      const { data } = await upstream("booking", `/api/getSlots/vendor/${vendorId}/game/${gameId}/${toCompactDate(date)}`, {
        requestId: ctx.requestId,
      });
      const slots = (data?.slots || []).map((s) => ({
        id: s.slot_id,
        start: s.start_time,
        end: s.end_time,
        available: Boolean(s.is_available) && Number(s.available_slot) > 0,
        left: Number(s.available_slot) || 0,
        price: Number(s.single_slot_price || 0),
      }));
      return { slots };
    },
  },

  "booking.quote": {
    auth: "none",
    limit: { perIp: 60 },
    async run(ctx, args) {
      const parsed = parseBookingArgs(args);
      const q = await quote(parsed, ctx.requestId);
      ctx.track("Booking Summary Viewed", { cafe_id: parsed.vendorId, game_id: parsed.gameId, slots: parsed.slotIds.length, amount: q.total, players: parsed.players });
      return q;
    },
  },

  "wallet.balance": {
    auth: "user",
    limit: { perIp: 60 },
    async run(ctx) {
      const { data } = await upstream("userOnboard", "/api/users/wallet", { token: hfgToken(ctx), requestId: ctx.requestId });
      return { balance: Number(data?.balance || 0) };
    },
  },

  "booking.create": {
    auth: "user",
    limit: { perIp: 15, perUser: 10 },
    async run(ctx, args) {
      const parsed = parseBookingArgs(args);
      const method = v.oneOf(args.paymentMethod, "paymentMethod", ["online", "pay_at_cafe", "wallet", "pass"]);
      const userPassId = method === "pass" ? v.int(args.userPassId, "userPassId") : null;
      if (method === "pass" && parsed.players > 1) throw new ValidationError("A pass covers one player. Choose another way to pay for a squad.");
      if (parsed.food.length && !["online", "wallet"].includes(method)) throw new ValidationError("Food can only be added when you pay online or from your wallet.");
      const q = await quote(parsed, ctx.requestId);
      if (method === "wallet" && !Number.isInteger(q.total)) throw new ValidationError("Hash Wallet pays whole rupees only. Please pay online for this booking.");
      if (!q.allBookable) {
        const e = new Error("Some of those slots were just taken. Please pick again.");
        e.status = 409;
        throw e;
      }
      const cafe = (await loadCafes(ctx.requestId)).find((c) => c.id === parsed.vendorId);
      const payments = await cafePayments(parsed.vendorId, ctx.requestId, cafe);
      if (method !== "pass" && !methodAllowed(payments, method)) {
        const e = new Error(method === "pay_at_cafe" ? "This cafe does not accept pay at cafe bookings." : "This cafe doesn't accept that payment method. Please pick another.");
        e.status = 400;
        throw e;
      }

      if (method === "pass") {
        // Same checks the backend applies, so a wrong pass fails before slots are held.
        const { data: owned } = await upstream("userOnboard", "/api/user/passes", { token: hfgToken(ctx), requestId: ctx.requestId });
        const pass = (Array.isArray(owned) ? owned : []).find((p) => Number(p.id) === userPassId);
        const fits = pass && (pass.vendor_id == null || Number(pass.vendor_id) === parsed.vendorId) && (!pass.valid_from || pass.valid_from <= parsed.date) && (!pass.valid_to || pass.valid_to >= parsed.date);
        if (!fits) {
          const e = new Error("That pass can't be used for this cafe or date.");
          e.status = 400;
          throw e;
        }
        if (!methodAllowed(payments, "pass", pass)) {
          const e = new Error(pass.vendor_id == null ? "This cafe doesn't accept Hash passes." : "This cafe isn't accepting its passes right now.");
          e.status = 400;
          throw e;
        }
      }

      ctx.track("Booking Started", { cafe_id: parsed.vendorId, game_id: parsed.gameId, slots: parsed.slotIds.length, payment_method: method });

      // Same payload as HFG-frontend booking_summary_screen.createBookingWithSlotMap.
      const { data } = await upstream("booking", "/api/bookings", {
        method: "POST",
        token: hfgToken(ctx),
        requestId: ctx.requestId,
        body: { slot_id: parsed.slotIds, game_id: parsed.gameId, book_date: parsed.date, is_pay_at_cafe: method === "pay_at_cafe", ...squadBody(parsed.players) },
      });
      const bookingMap = {};
      if (Array.isArray(data?.bookings)) {
        for (const b of data.bookings) if (b.booking_id && b.slot_id) bookingMap[b.booking_id] = b.slot_id;
      } else if (Array.isArray(data?.booking_ids)) {
        data.booking_ids.forEach((id, i) => {
          if (parsed.slotIds[i]) bookingMap[id] = parsed.slotIds[i];
        });
      }
      const bookingIds = Object.keys(bookingMap).map(Number);
      if (!bookingIds.length) {
        const e = new Error("We couldn't hold those slots. Please try again.");
        e.status = 409;
        throw e;
      }

      if (method === "pay_at_cafe") {
        ctx.track("Booking Confirmed", { booking_id: bookingIds[0], payment_method: "pay_at_cafe", amount: q.total, status: "pending_acceptance" });
        return { status: "pending_acceptance", bookingIds, total: q.total };
      }

      if (method === "pass") {
        try {
          await confirm(ctx, { bookingIds, paymentMode: "date_pass", paymentId: `PASS_${Date.now()}`, date: parsed.date, userPassId }, ctx.requestId);
        } catch (error) {
          await releaseBookings(bookingMap, parsed.date, ctx.requestId);
          ctx.track("Payment Failed", { reason: "pass", payment_gateway: "pass" });
          throw error;
        }
        ctx.track("Booking Confirmed", { booking_id: bookingIds[0], payment_method: "pass", amount: 0 });
        return { status: "confirmed", bookingIds, total: 0, paidWithPass: true };
      }

      if (method === "wallet") {
        try {
          await confirm(ctx, { bookingIds, paymentMode: "wallet", paymentId: `WALLET_${Date.now()}`, date: parsed.date, players: parsed.players, food: parsed.food }, ctx.requestId);
        } catch (error) {
          ctx.track("Payment Failed", { reason: "wallet", payment_gateway: "wallet" });
          if (error instanceof UpstreamError && error.status >= 500) return unclear(bookingIds);
          await releaseBookings(bookingMap, parsed.date, ctx.requestId);
          throw error;
        }
        ctx.track("Booking Confirmed", { booking_id: bookingIds[0], payment_method: "wallet", amount: q.total });
        return { status: "confirmed", bookingIds, total: q.total };
      }

      // Online payment: create the Razorpay order for the server-computed total.
      const amountPaise = Math.round(q.total * 100);
      if (!(amountPaise > 0)) {
        await releaseBookings(bookingMap, parsed.date, ctx.requestId);
        const e = new Error("Nothing to pay for these slots. Please contact the cafe.");
        e.status = 409;
        throw e;
      }
      let order;
      try {
        ({ data: order } = await upstream("booking", "/api/create_order", {
          method: "POST",
          token: hfgToken(ctx),
          requestId: ctx.requestId,
          // vendor_id + booking_id let hfg-booking check the cafe accepts online payment.
          body: { amount: amountPaise, currency: "INR", receipt: `web_${Date.now()}`, vendor_id: parsed.vendorId, booking_id: bookingIds },
        }));
      } catch (error) {
        await releaseBookings(bookingMap, parsed.date, ctx.requestId);
        throw error;
      }
      if (!order?.id || Number(order.amount) !== amountPaise) {
        await releaseBookings(bookingMap, parsed.date, ctx.requestId);
        const e = new Error("Payment could not be started. Please try again.");
        e.status = 502;
        throw e;
      }
      const intent = sealIntent({
        kind: "booking",
        uid: ctx.session.uid,
        bookingMap,
        vendorId: parsed.vendorId,
        gameId: parsed.gameId,
        date: parsed.date,
        players: parsed.players,
        food: parsed.food,
        orderId: order.id,
        amount: amountPaise,
        exp: Math.floor(Date.now() / 1000) + 20 * 60,
      });
      ctx.track("Payment Initiated", { booking_id: bookingIds[0], amount: q.total, payment_method_selected: "razorpay" });
      return {
        status: "payment_required",
        intent,
        total: q.total,
        checkout: razorpayCheckout(ctx, { id: order.id, amount: amountPaise }, `${q.gameName || "Gaming"} booking`),
      };
    },
  },

  "booking.confirmPayment": {
    auth: "user",
    limit: { perIp: 20, perUser: 10 },
    async run(ctx, args) {
      const intent = intentFor(ctx, args.intent);
      const { paymentId, orderId, signature } = parseRazorpay(args, intent.orderId);
      if (!(await claimOnce(`confirm:${orderId}`, 90))) {
        const e = new Error("We're already confirming this payment. Check My Bookings in a moment.");
        e.status = 409;
        throw e;
      }
      const bookingIds = Object.keys(intent.bookingMap).map(Number);

      // 1) Capture (backend verifies the Razorpay HMAC signature + ownership).
      try {
        await upstream("booking", "/api/capture_payment", {
          method: "POST",
          token: hfgToken(ctx),
          requestId: ctx.requestId,
          // booking_id lets the backend's cafe payment policy find the cafe.
          body: { razorpay_payment_id: paymentId, razorpay_order_id: orderId, razorpay_signature: signature, booking_id: Object.keys(intent.bookingMap).map(Number) },
        });
      } catch (error) {
        // Without a clear answer the money may still be taken (Razorpay captures by
        // itself), so go on: confirm checks the payment with Razorpay again.
        if (!(error instanceof UpstreamError) || error.status < 500) {
          await releaseBookings(intent.bookingMap, intent.date, ctx.requestId);
          ctx.track("Payment Failed", { reason: "capture", payment_gateway: "razorpay" });
          throw error;
        }
      }
      ctx.track("Payment Success", { transaction_id: paymentId, booking_id: bookingIds[0], payment_gateway: "razorpay" });

      // 2) Confirm the bookings against the captured payment.
      try {
        await confirm(ctx, { bookingIds, paymentMode: "gateway", paymentId, orderId, date: intent.date, players: intent.players, food: intent.food }, ctx.requestId);
      } catch (error) {
        // Money was captured. Releasing slots here would charge the player
        // for nothing, so ambiguous failures are left for reconciliation.
        log("error", "booking.confirm_after_capture_failed", { requestId: ctx.requestId, status: error.status });
        if (error instanceof UpstreamError && error.body?.code === "slot_taken_after_payment") {
          return {
            status: "slot_taken",
            message: "Your payment arrived after the hold ended and someone else has this time now. Hash support has been told and will refund you. Keep this payment ID.",
            paymentId,
          };
        }
        return {
          status: "needs_attention",
          message: "Payment received. We're finalising your booking - it will appear in My Bookings shortly. If it doesn't, contact support with your payment id.",
          paymentId,
        };
      }
      ctx.track("Booking Confirmed", { booking_id: bookingIds[0], payment_method: "razorpay", amount: intent.amount / 100 });
      return { status: "confirmed", bookingIds, total: intent.amount / 100 };
    },
  },

  "booking.abandon": {
    auth: "user",
    limit: { perIp: 20 },
    async run(ctx, args) {
      const intent = intentFor(ctx, args.intent);
      await releaseBookings(intent.bookingMap, intent.date, ctx.requestId);
      ctx.track("Payment Failed", { reason: v.optStr(args.reason, "reason", { max: 60 }) || "dismissed", payment_gateway: "razorpay" });
      return { status: "released" };
    },
  },

};
