import "server-only";
import { hfgToken } from "@/lib/server/hfg-token";
import { loadTournament } from "@/lib/server/tournaments";
import { upstream } from "@/lib/server/upstream";
import { clean, v } from "@/lib/server/validate";

/*
 * Cafe tournaments. The player comes from the session, never from the request. Entry fees are paid at
 * the cafe, so nothing here takes a payment.
 */

const uuid = (value, name = "id") => v.str(value, name, { max: 36, pattern: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i });

const shapeEntry = (data) => {
  const e = data?.entry;
  if (!e) return { entry: null };
  return {
    entry: {
      teamId: e.team_id, team: e.team_name, solo: Boolean(e.is_individual), captain: e.role === "captain",
      status: e.status, paid: e.payment_status === "paid", due: Number(e.payment_due) || 0,
      checkedIn: Boolean(e.checked_in_at), canCheckIn: Boolean(e.can_check_in), canLeave: Boolean(e.can_leave),
      players: (e.players || []).map((p) => p.name), guests: e.guest_players || [], openSeats: Number(e.open_seats) || 0,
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

  "tournament.mine": {
    auth: "user",
    limit: { perIp: 60 },
    async run(ctx) {
      const { data } = await upstream("userOnboard", "/api/me/tournaments", { token: hfgToken(ctx), requestId: ctx.requestId });
      return {
        tournaments: (Array.isArray(data) ? data : []).map((t) => ({
          id: t.id, title: t.title, game: t.game, phase: t.flag, canceled: Boolean(t.canceled), startAt: t.start_at, cafe: t.hosted_by || "Gaming cafe",
          team: t.team_name, status: t.status, due: Number(t.payment_due) || 0, checkedIn: Boolean(t.checked_in_at),
        })),
      };
    },
  },
};
