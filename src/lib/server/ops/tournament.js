import "server-only";
import { hfgToken } from "@/lib/server/hfg-token";
import { loadTournament } from "@/lib/server/tournaments";
import { upstream } from "@/lib/server/upstream";
import { clean, v } from "@/lib/server/validate";

/*
 * Tournaments of cafes and esports organizers. The player comes from the session, never from the request.
 * Entry fees are paid at the cafe or straight to the organizer, so nothing here takes a payment.
 */

const uuid = (value, name = "id") => v.str(value, name, { max: 36, pattern: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i });

const https = (url) => (typeof url === "string" && (url.startsWith("https://") || (process.env.NODE_ENV !== "production" && url.startsWith("http://localhost"))) ? url : "");
const room = (r) => ({ at: r.scheduled_at, map: r.map_name || "", roomId: r.room_id || "", password: r.room_password || "" });

/** Rooms, the open knockout match and the prize: only this team may see them. */
const shapePlay = (e) => ({
  waiting: Boolean(e.waiting_approval), payQr: https(e.payment_qr_url), entryUrl: https(e.entry_url), passUrl: https(e.pass_url),
  rooms: (e.rooms || []).map((r) => ({
    ...room(r), stage: r.stage, group: r.group, number: r.match_number, slot: r.slot, finished: Boolean(r.finished), placement: r.placement, kills: r.kills, points: r.points,
  })),
  match: e.match && {
    ...room(e.match), id: e.match.id, round: e.match.round_number, rival: e.match.opponent || "", rivalId: e.match.opponent_id, side: e.match.side, server: e.match.server_region || "",
    canReport: Boolean(e.match.can_report), rivalReported: Boolean(e.match.opponent_reported),
    mine: e.match.my_report ? { won: Boolean(e.match.my_report.won), a: e.match.my_report.team_a_score, b: e.match.my_report.team_b_score } : null,
  },
  prize: e.prize && { rank: e.prize.rank, amount: Number(e.prize.amount) || 0, label: e.prize.label || "", paidAt: e.prize.paid_at, confirmedAt: e.prize.confirmed_at, canConfirm: Boolean(e.prize.can_confirm) },
});

const shapeEntry = (data) => {
  const e = data?.entry;
  if (!e) return { entry: null };
  return {
    entry: {
      teamId: e.team_id, team: e.team_name, solo: Boolean(e.is_individual), captain: e.role === "captain",
      status: e.status, paid: e.payment_status === "paid", due: Number(e.payment_due) || 0,
      checkedIn: Boolean(e.checked_in_at), canCheckIn: Boolean(e.can_check_in), canLeave: Boolean(e.can_leave),
      players: (e.players || []).map((p) => p.name), guests: e.guest_players || [], openSeats: Number(e.open_seats) || 0,
      ...shapePlay(e),
    },
  };
};

const call = (ctx, id, path = "", options = {}) =>
  upstream("userOnboard", `/api/events/${id}/entry${path}`, { token: hfgToken(ctx), requestId: ctx.requestId, ...options });

// A whole cafe can be on one Wi-Fi address on tournament day, so per-address limits are high here.
export const tournamentOps = {
  "tournament.view": {
    auth: "none",
    limit: { perIp: 600 },
    async run(ctx, args) {
      return { tournament: await loadTournament(uuid(args.id), ctx.requestId, { fresh: args.fresh === true }) };
    },
  },

  "tournament.entry": {
    auth: "user",
    limit: { perIp: 600 },
    async run(ctx, args) {
      return shapeEntry((await call(ctx, uuid(args.id))).data);
    },
  },

  "tournament.enter": {
    auth: "user",
    limit: { perIp: 60, perUser: 10 },
    async run(ctx, args) {
      const id = uuid(args.id);
      const players = Array.isArray(args.players) ? args.players.slice(0, 20).map((p) => clean(v.optStr(p, "player name", { max: 60 }))).filter(Boolean) : [];
      // The browser only ever has the masked account number, so an empty field means "use that one".
      const phone = args.phone ? v.phone(args.phone) : String(ctx.session.phone || "").replace(/[\s-]/g, "");
      const { data, status } = await call(ctx, id, "", {
        method: "POST",
        body: { team_name: clean(v.str(args.team, "name", { max: 60 })), players, contact_phone: phone },
      });
      if (status === 201) ctx.track("Tournament Entered", { event_id: id, players: players.length + 1 });
      return shapeEntry(data);
    },
  },

  "tournament.join": {
    auth: "user",
    limit: { perIp: 60, perUser: 10 },
    async run(ctx, args) {
      const id = uuid(args.id);
      const { data } = await call(ctx, id, "/join", { method: "POST", body: { team_id: uuid(args.teamId, "team") } });
      ctx.track("Tournament Team Joined", { event_id: id });
      return shapeEntry(data);
    },
  },

  "tournament.checkIn": {
    auth: "user",
    limit: { perIp: 120, perUser: 10 },
    async run(ctx, args) {
      return shapeEntry((await call(ctx, uuid(args.id), "/check-in", { method: "POST", body: {} })).data);
    },
  },

  "tournament.leave": {
    auth: "user",
    limit: { perIp: 60, perUser: 10 },
    async run(ctx, args) {
      const { data } = await call(ctx, uuid(args.id), "", { method: "DELETE" });
      return { withdrawn: Boolean(data?.withdrawn), entry: null };
    },
  },

  "tournament.report": {
    auth: "user",
    limit: { perIp: 120, perUser: 10 },
    async run(ctx, args) {
      const id = uuid(args.id), match = uuid(args.matchId, "match"), team = uuid(args.teamId, "team");
      const score = (value) => (value === undefined || value === null || value === "" ? null : v.int(value, "score", { min: 0, max: 9999 }));
      const proof = args.proof ? v.str(args.proof, "proof link", { max: 500, pattern: /^https:\/\/\S+$/i }) : null;
      await upstream("userOnboard", `/api/events/${id}/matches/${match}/result-submissions`, {
        token: hfgToken(ctx), requestId: ctx.requestId, method: "POST",
        body: { team_id: team, winner_team_id: uuid(args.winnerId, "winner"), team_a_score: score(args.a), team_b_score: score(args.b), screenshot_url: proof, notes: clean(v.optStr(args.note, "note", { max: 500 })) },
      });
      return shapeEntry((await call(ctx, id)).data);
    },
  },

  "tournament.dispute": {
    auth: "user",
    limit: { perIp: 60, perUser: 5 },
    async run(ctx, args) {
      const id = uuid(args.id), match = uuid(args.matchId, "match");
      await upstream("userOnboard", `/api/events/${id}/matches/${match}/disputes`, {
        token: hfgToken(ctx), requestId: ctx.requestId, method: "POST",
        body: { team_id: uuid(args.teamId, "team"), reason: clean(v.str(args.reason, "reason", { min: 3, max: 500 })) },
      });
      return shapeEntry((await call(ctx, id)).data);
    },
  },

  "tournament.prizeReceived": {
    auth: "user",
    limit: { perIp: 60, perUser: 10 },
    async run(ctx, args) {
      return shapeEntry((await call(ctx, uuid(args.id), "/prize-received", { method: "POST", body: {} })).data);
    },
  },

  "tournament.mine": {
    auth: "user",
    limit: { perIp: 60 },
    async run(ctx) {
      const { data } = await upstream("userOnboard", "/api/me/tournaments?include=organizer", { token: hfgToken(ctx), requestId: ctx.requestId });
      return {
        tournaments: (Array.isArray(data) ? data : []).map((t) => ({
          id: t.id, title: t.title, game: t.game, phase: t.flag, canceled: Boolean(t.canceled), startAt: t.start_at, cafe: t.hosted_by || "Gaming cafe",
          organized: t.source === "organizer", team: t.team_name, status: t.status, waiting: t.source === "organizer" && t.status === "pending" && !(Number(t.payment_due) > 0), due: Number(t.payment_due) || 0, checkedIn: Boolean(t.checked_in_at),
        })),
      };
    },
  },
};
