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
    cafe: e.hosted_by || "Gaming cafe",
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

/** The whole public page: details, teams and bracket. Throws UpstreamError (404 when it does not exist).
 * `fresh` is for a player who just changed an entry or opened a new team's invite: at most 2 seconds old. */
export function loadTournament(id, requestId, { fresh = false } = {}) {
  return cached(`cup:${fresh ? "fresh:" : ""}${id}`, fresh ? 2_000 : 10_000, async () => {
    const [{ data: e }, matches] = await Promise.all([
      upstream("userOnboard", `/api/events/${id}`, { requestId, timeoutMs: 15000 }),
      upstream("userOnboard", `/api/events/${id}/matches`, { requestId, timeoutMs: 15000 }).then((r) => r.data).catch(() => []),
    ]);
    if (e?.source !== "cafe") throw Object.assign(new Error("Tournament not found."), { status: 404 });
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
    };
  });
}

/**
 * Cafe tournaments for page listings. Kept by Next's data cache for two minutes, so /tournaments stays a
 * static page that updates itself; when the backend is down the last good list keeps showing.
 */
export async function listTournaments({ cafeId, limit = 60 } = {}) {
  const qs = new URLSearchParams({ source: "cafe", limit: String(limit), ...(cafeId ? { vendor_id: String(cafeId) } : {}) });
  try {
    const res = await fetch(`${UPSTREAMS.userOnboard()}/api/events/public?${qs}`, {
      headers: { Accept: "application/json" }, next: { revalidate: 120 }, signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const rows = await res.json();
    return rows.filter((e) => e.source === "cafe").map(shapeTournament);
  } catch (error) {
    log("warn", "tournaments.list_unavailable", { error: error?.name, message: String(error?.message || "").slice(0, 80) });
    return [];
  }
}
