import "server-only";
import { log } from "@/lib/secure/http";
import { UPSTREAMS, upstream } from "@/lib/server/upstream";
import { cached } from "@/lib/server/ops/booking";

const https = (url) => (typeof url === "string" && url.startsWith("https://") ? url : "");

/** What a card needs, from the public list or detail of hfg-user-onboard. */
export function shapeTournament(e) {
  return {
    id: String(e.id),
    title: e.title || "Tournament",
    game: e.game || "",
    points: e.format === "points_table",
    phase: e.flag,
    canceled: Boolean(e.canceled),
    startAt: e.start_at,
    endAt: e.end_at,
    closesAt: e.registration_deadline || e.start_at,
    cafeId: Number(e.vendor_id) || null,
    cafe: e.hosted_by || (e.source === "organizer" ? "Tournament host" : "Gaming cafe"),
    organized: e.source === "organizer", // by an esports organizer, not by a cafe
    online: e.source === "organizer" && e.venue_type !== "venue",
    fee: Number(e.registration_fee) || 0,
    payAtCafe: e.payment_mode !== "online",
    prizes: Array.isArray(e.prize_breakdown) ? e.prize_breakdown.map((p) => ({ rank: Number(p.rank), label: String(p.label || ""), amount: Number(p.amount) || 0 })) : [],
    prizePool: Number(e.prize_pool) || 0,
    sponsor: e.prize_source === "sponsor" ? e.sponsor_name || "" : "",
    sponsors: (Array.isArray(e.sponsors) ? e.sponsors : []).slice(0, 6).filter((s) => s?.name)
      .map((s) => ({ name: String(s.name), logo: https(s.logo_url), url: https(s.url), main: Boolean(s.presenter) })),
    solo: e.team_mode === "Solo",
    teamSize: Number(e.team_size) || 1,
    places: e.capacity_team ?? null,
    entries: Number(e.entries_count) || 0,
    spotsLeft: e.spots_left ?? null,
    open: Boolean(e.registration_open),
    banner: https(e.banner_image_url),
  };
}

const shapeMatch = (m) => ({
  id: m.id, round: m.round_number, number: m.match_number, bye: Boolean(m.is_bye),
  a: m.team_a_id, b: m.team_b_id, aName: m.team_a_name, bName: m.team_b_name,
  aScore: m.team_a_score, bScore: m.team_b_score, winner: m.winner_team_id,
});

const text = (value) => (value ? String(value) : "");

/** What only tournaments of esports organizers have. */
const shapeOrganized = (e) => ({
  host: { name: e.organizer?.name || e.hosted_by, slug: text(e.organizer?.slug), logo: https(e.organizer?.logo_url), verified: Boolean(e.organizer?.verified) },
  venue: text(e.venue), stream: https(e.stream_url), discord: https(e.discord_url), approval: Boolean(e.entry_approval),
  scoring: e.points_system && Array.isArray(e.points_system.placement) ? { placement: e.points_system.placement.map(Number), kill: Number(e.points_system.kill) || 0 } : null,
  news: (e.announcements || []).map((a) => ({ text: String(a.body), at: a.created_at })),
  stages: (e.stages || []).map((s) => ({
    name: String(s.name),
    groups: (s.groups || []).map((g) => ({
      name: String(g.name),
      rows: (g.standings || []).map((r) => ({ id: r.team_id, name: r.team_name, rank: r.rank, played: r.played, wins: r.wins, kills: r.kills, points: r.points })),
      matches: (g.matches || []).map((m) => ({ number: m.match_number, map: text(m.map_name), at: m.scheduled_at, finished: Boolean(m.finished) })),
    })),
  })),
  paidPrizes: Object.fromEntries((e.prizes_paid || []).map((p) => [p.rank, p.confirmed ? "confirmed" : "paid"])),
});

/** The whole public page: details, teams and bracket. Throws UpstreamError (404 when it does not exist).
 * `fresh` is for a player who just changed an entry or opened a new team's invite: at most 2 seconds old. */
export function loadTournament(id, requestId, { fresh = false } = {}) {
  return cached(`cup:${fresh ? "fresh:" : ""}${id}`, fresh ? 2_000 : 10_000, async () => {
    const [{ data: e }, matches] = await Promise.all([
      upstream("userOnboard", `/api/events/${id}`, { requestId, timeoutMs: 15000 }),
      upstream("userOnboard", `/api/events/${id}/matches`, { requestId, timeoutMs: 15000 }).then((r) => r.data).catch(() => []),
    ]);
    if (!["cafe", "organizer"].includes(e?.source)) throw Object.assign(new Error("Tournament not found."), { status: 404 });
    return {
      ...shapeTournament(e),
      description: e.description || "",
      rules: e.match_rules || "",
      server: e.server || "",
      maps: Array.isArray(e.map_pool) ? e.map_pool.map(String) : [],
      maxTeamSize: Number(e.max_team_size) || 1,
      checkInAt: e.check_in_starts_at,
      cancelReason: e.cancel_reason || "",
      teams: (e.teams || []).map((t) => ({ id: t.id, name: t.name, rank: t.rank, finalRank: t.final_rank, points: t.points, confirmed: t.confirmed })),
      matches: Array.isArray(matches) ? matches.map(shapeMatch) : [],
      ...(e.source === "organizer" ? shapeOrganized(e) : {}),
    };
  });
}

/**
 * Tournaments of cafes and verified esports organizers for page listings. Kept by Next's data cache for two minutes, so /tournaments stays a
 * static page that updates itself; when the backend is down the last good list keeps showing.
 */
export async function listTournaments({ cafeId, organizer, limit = 60 } = {}) {
  const source = cafeId ? "cafe" : organizer ? "organizer" : "cafe,organizer";
  const qs = new URLSearchParams({ source, limit: String(limit), ...(cafeId ? { vendor_id: String(cafeId) } : {}), ...(organizer ? { organizer } : {}) });
  try {
    const res = await fetch(`${UPSTREAMS.userOnboard()}/api/events/public?${qs}`, {
      headers: { Accept: "application/json" }, next: { revalidate: 120 }, signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const rows = await res.json();
    return rows.filter((e) => source.split(",").includes(e.source)).map(shapeTournament);
  } catch (error) {
    log("warn", "tournaments.list_unavailable", { error: error?.name, message: String(error?.message || "").slice(0, 80) });
    return [];
  }
}

const count = (n) => Number(n) || 0;
const shapeOrganizer = (o) => ({
  slug: String(o.slug), name: String(o.name), kind: o.kind || "", city: o.city || "", about: o.about || "", logo: https(o.logo_url),
  links: { website: https(o.links?.website), instagram: https(o.links?.instagram), discord: https(o.links?.discord), youtube: https(o.links?.youtube) },
  games: (o.games || []).map(String), verifiedAt: o.verified_at,
  record: { finished: count(o.record?.finished), running: count(o.record?.running), won: count(o.record?.prizes_won), paid: count(o.record?.prizes_paid), confirmed: count(o.record?.prizes_confirmed) },
});

/** Verified esports organizers; an empty list when the backend is down. */
export async function listOrganizers() {
  try {
    const res = await fetch(`${UPSTREAMS.userOnboard()}/api/organizers`, {
      headers: { Accept: "application/json" }, next: { revalidate: 300 }, signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    return (await res.json()).map(shapeOrganizer);
  } catch (error) {
    log("warn", "organizers.list_unavailable", { error: error?.name, message: String(error?.message || "").slice(0, 80) });
    return [];
  }
}

/** One verified organizer. Throws UpstreamError, 404 when there is none. */
export const loadOrganizer = (slug, requestId) =>
  cached(`organizer:${slug}`, 60_000, async () => shapeOrganizer((await upstream("userOnboard", `/api/organizers/${encodeURIComponent(slug)}`, { requestId, timeoutMs: 15000 })).data));
