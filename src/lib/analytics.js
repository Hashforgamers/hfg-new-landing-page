// One place to send events to Firebase Analytics (GA4) and the Meta Pixel.
// Intent signals stay custom; only confirmed outcomes should use recommended conversion events.
import { FIREBASE_CONFIG } from '@/lib/site';

let firebase = null; // Promise<{ analytics, logEvent }> once started
const queue = [];

// Starts Firebase Analytics in the browser. Firebase loads gtag itself, so the manual
// gtag script in Analytics.jsx is only used when no Firebase config is set.
export function initFirebaseAnalytics() {
  if (typeof window === 'undefined' || !FIREBASE_CONFIG || firebase) return firebase;
  firebase = (async () => {
    const [{ initializeApp, getApps }, fa] = await Promise.all([import('firebase/app'), import('firebase/analytics')]);
    if (!(await fa.isSupported())) return null;
    const app = getApps()[0] || initializeApp(FIREBASE_CONFIG);
    // Page views are sent by Analytics.jsx on every route change.
    const analytics = fa.initializeAnalytics(app, { config: { send_page_view: false } });
    queue.splice(0).forEach(([name, params]) => fa.logEvent(analytics, name, params));
    return { analytics, logEvent: fa.logEvent };
  })().catch(() => null);
  return firebase;
}

// Attributes that segment every later event, e.g. { visitor_type: 'cafe' }.
export function setUserProps(props) {
  if (typeof window === 'undefined') return;
  if (!FIREBASE_CONFIG) return window.gtag?.('set', 'user_properties', props);
  initFirebaseAnalytics()?.then(async (fb) => {
    if (fb) (await import('firebase/analytics')).setUserProperties(fb.analytics, props);
  });
}

function sendGa(name, params) {
  if (!FIREBASE_CONFIG) return window.gtag?.('event', name, params);
  if (!firebase) return queue.push([name, params]);
  firebase.then((fb) => fb?.logEvent(fb.analytics, name, params));
}

// Diagnostics that are useless as ad signals.
const GA_ONLY = new Set(['web_vitals', 'exception', 'scroll_depth', 'form_validation_error']);

export function track(name, params = {}) {
  if (typeof window === 'undefined') return;
  try {
    sendGa(name, params);
    // Page views map to Meta's standard event; everything else stays custom so
    // Meta/GA conversion reporting does not inflate actual customer conversions.
    if (name === 'page_view') window.fbq?.('track', 'PageView');
    else if (!GA_ONLY.has(name)) window.fbq?.('trackCustom', name, params);
  } catch {
    // Analytics must never break the page.
  }
}

// GA4 recommended e-commerce events (see lib/commerce.js) and the Meta standard event
// each one maps to, so ad platforms see real views, carts, checkouts and purchases.
const META_STANDARD = {
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  add_payment_info: 'AddPaymentInfo',
  purchase: 'Purchase',
  search: 'Search',
  sign_up: 'CompleteRegistration',
};

export function trackCommerce(name, params = {}) {
  if (typeof window === 'undefined') return;
  try {
    sendGa(name, { ...params, platform: 'web' });
    const meta = META_STANDARD[name];
    if (!meta) return;
    const items = params.items || [];
    window.fbq?.('track', meta, {
      ...(params.value !== undefined ? { value: params.value, currency: params.currency || 'INR' } : {}),
      ...(items.length ? { content_ids: items.map((i) => i.item_id), content_type: 'product', num_items: items.reduce((n, i) => n + (i.quantity || 1), 0) } : {}),
      ...(params.search_term ? { search_string: params.search_term } : {}),
    }, params.transaction_id ? { eventID: `${name}_${params.transaction_id}` } : undefined);
  } catch {
    // Analytics must never break the page.
  }
}

// Reads data-track="event_name" plus any data-track-<param>="value" attributes.
export function trackFromElement(el) {
  const name = el?.dataset?.track;
  if (!name) return;
  const params = {};
  for (const [key, value] of Object.entries(el.dataset)) {
    if (key.startsWith('track') && key !== 'track') {
      const param = key.slice(5).replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`).replace(/^_/, '');
      params[param] = value;
    }
  }
  track(name, params);
}
