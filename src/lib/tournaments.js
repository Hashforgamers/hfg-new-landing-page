// Shared by the server and the browser: names, dates and links of tournaments.

const GAMES = {
  valorant: "Valorant", cs2: "Counter-Strike 2", bgmi: "BGMI", freefire: "Free Fire", fc26: "EA FC 26", fc25: "EA FC 25",
  tekken8: "Tekken 8", dota2: "Dota 2", gta5: "GTA V",
};
export const gameName = (slug) => GAMES[String(slug || "").toLowerCase()] || (!slug || slug === "custom" ? "Gaming" : String(slug));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isTournamentId = (id) => UUID.test(String(id || ""));

/**
 * Share links use /cup/, not /tournaments/: the installed Hash app claims hashforgamers.com/tournaments/*
 * and today opens its home screen for them. next.config.mjs sends /tournaments/<id> here.
 */
export const cupPath = (id) => `/cup/${id}`;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const isOrganizerSlug = (slug) => String(slug || "").length <= 80 && SLUG.test(String(slug || ""));
/** Hash Tournaments, the app where hosts sign up and run their tournaments. */
const HOST_APP = (process.env.NEXT_PUBLIC_HOST_URL || "https://host.hashforgamers.com").replace(/\/(login)?\/*$/, "");
export const HOST_URL = `${HOST_APP}/login`;
export const HOST_TERMS_URL = `${HOST_APP}/terms`;
/** The page for people who want to host. Not /host: the Hash app claims that path. */
export const HOST_PAGE = "/host-a-tournament";
export const organizerPath = (slug) => `/organizers/${slug}`;

export const place = (n) => ["1st", "2nd", "3rd"][n - 1] || `${n}th`;
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
export const prizeText = (p) => [p.amount ? inr(p.amount) : "", p.label].filter(Boolean).join(" + ");
export const entryText = (t) => (t.fee > 0 ? `${inr(t.fee)} ${t.solo ? "a player" : "a team"}` : "Free");

/** Always India time, so the server and every phone print the same thing. */
export function when(iso, { year = false, time = true } = {}) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}),
    ...(time ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(d).replace(/\s(am|pm)\b/i, (_, m) => `\u00a0${m.toUpperCase()}`);
}

export const roundName = (round, rounds) => ["Final", "Semi-finals", "Quarter-finals"][rounds - round] || `Round ${round}`;

/** One short line for cards. */
export function statusLine(t) {
  if (t.canceled) return { text: "Canceled", tone: "muted" };
  if (t.phase === "completed") return { text: "Finished", tone: "muted" };
  if (t.phase === "live") return { text: "Live now", tone: "live" };
  if (t.matches?.length || t.stages?.length) return { text: "Being played", tone: "live" };
  if (!t.open) return { text: t.spotsLeft === 0 ? "Full" : "Online entries closed", tone: "muted" };
  if (t.spotsLeft !== null && t.spotsLeft <= 3) return { text: `${t.spotsLeft} ${t.spotsLeft === 1 ? "place" : "places"} left`, tone: "warn" };
  return { text: "Entries open", tone: "open" };
}
