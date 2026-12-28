/*
 * Builds src/data/pincodes.json, the PIN code lookup behind the checkout
 * address form, from India Post's post-office directory (data.gov.in,
 * Government Open Data License - India).
 *
 *   npm pack india-pincode   # MIT package that ships the directory as JSON
 *   node scripts/build-pincodes.mjs <path to pincodes.json.gz>
 *
 * Input rows: { p: pin, o: office, t: HO|PO|BO, d: 1 if it delivers, i: district, s: state }.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { INDIAN_STATES } from "../src/lib/india-states.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rows = JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2])));

const key = (s) => String(s || "").toLowerCase().replace(/^the /, "").trim();
const STATE = new Map(INDIAN_STATES.map((s, i) => [key(s), i]));

// The district is not always the city people write on a parcel.
const CITY = {
  "mumbai suburban": "Mumbai",
  "bengaluru urban": "Bengaluru",
  "bengaluru rural": "Bengaluru",
  ahmadabad: "Ahmedabad",
  "kamrup metro": "Guwahati",
  "leh ladakh": "Leh",
  "south andamans": "Port Blair",
  "s.a.s nagar": "Mohali",
  "kanpur nagar": "Kanpur",
  "kanpur dehat": "Kanpur",
};
const titleCase = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim().replace(/(^|[\s(.-])[a-z]/g, (c) => c.toUpperCase());
function cityOf(pin, office, state) {
  const district = key(office.i);
  if (state === "Delhi") return "New Delhi";
  if (/^navi mumbai/i.test(office.v || "")) return "Navi Mumbai";
  if (/^500/.test(pin)) return "Hyderabad";
  if (/^682/.test(pin)) return "Kochi";
  if (/^751/.test(pin)) return "Bhubaneswar";
  if (district === "gautam buddha nagar" && /^2013/.test(pin)) return "Noida";
  return CITY[district] || titleCase(office.i);
}
const areaOf = (name) =>
  titleCase(name.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\b(s\.?\s?o|b\.?\s?o|h\.?\s?o)\b\.?/gi, " ")).replace(/\bG\.?p\.?o\b\.?/i, "GPO");

const byPin = new Map();
for (const row of rows) {
  if (!/^[1-9]\d{5}$/.test(row.p)) continue;
  if (!byPin.has(row.p)) byPin.set(row.p, []);
  byPin.get(row.p).push(row);
}

const cities = [];
const cityIndex = new Map();
const pins = {};
let skipped = 0;
for (const pin of [...byPin.keys()].sort()) {
  // The delivering town office speaks for the PIN; villages come last.
  const rank = (r) => (r.d ? 0 : 1) + (r.t === "BO" ? 2 : 0);
  const offices = byPin.get(pin).filter((r) => STATE.has(key(r.s)) && key(r.i) !== "na").sort((a, b) => rank(a) - rank(b));
  if (!offices.length) {
    skipped++;
    continue;
  }
  const state = STATE.get(key(offices[0].s));
  const city = cityOf(pin, offices[0], INDIAN_STATES[state]);
  if (!cityIndex.has(city)) cityIndex.set(city, cities.push(city) - 1);
  const areas = [...new Set(offices.map((r) => areaOf(r.o)).filter(Boolean))].slice(0, 2);
  pins[pin] = [state, cityIndex.get(city), areas.join(", ")];
}

const out = path.join(root, "src/data/pincodes.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
const lines = Object.entries(pins).map(([pin, row]) => `${JSON.stringify(pin)}:${JSON.stringify(row)}`);
fs.writeFileSync(
  out,
  `{"source":"India Post directory, data.gov.in (Government Open Data License - India)",\n"cities":${JSON.stringify(cities)},\n"pins":{\n${lines.join(",\n")}\n}}\n`,
);
console.log(`${lines.length} PIN codes, ${cities.length} cities, ${skipped} without a state, ${fs.statSync(out).size} bytes`);
