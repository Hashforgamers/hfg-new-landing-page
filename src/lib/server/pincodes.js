import "server-only";
import { INDIAN_STATES } from "@/lib/india-states";

const LIMIT = 50;
let index = null;

async function load() {
  if (!index) {
    const { default: data } = await import("@/data/pincodes.json");
    index = Object.entries(data.pins).map(([pin, [state, city, area]]) => ({ pin, area, city: data.cities[city], state: INDIAN_STATES[state] }));
  }
  return index;
}

const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/**
 * PIN codes starting with `digits`; the chosen city and state come first.
 * Without at least three digits, only the PINs of that city are listed.
 */
export async function suggestPins({ digits = "", city = "", state = "" }) {
  const all = await load();
  const matches = digits ? all.filter((p) => p.pin.startsWith(digits)) : all;
  const local = (p) => city && same(p.city, city.trim()) && (!state || same(p.state, state.trim()));
  const here = matches.filter(local);
  const rest = digits.length >= 3 ? matches.filter((p) => !local(p)) : [];
  return [...here, ...rest].slice(0, LIMIT);
}
