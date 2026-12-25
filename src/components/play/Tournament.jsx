"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/SiteLink";
import { BadgeCheck, Banknote, CalendarDays, Check, MapPin, Navigation, Swords, Trophy, Users } from "lucide-react";
import { secureCall } from "@/lib/secure/client";
import { cupPath, entryText, gameName, organizerPath, place, prizeText, roundName, statusLine, when } from "@/lib/tournaments";
import { track as siteTrack } from "@/lib/analytics";
import { track } from "@/lib/analytics-client";
import { useAuth, useRequireLogin } from "./PlayShell";
import { ShareMenu } from "./ProductDetail";
import { MatchPanel, PrizePanel, RoomsPanel, StageTables } from "./TournamentPlay";
import { Button, Field, Input, Notice, Panel, Spinner, buttonClass, cx, inr } from "./ui";

const REFRESH_MS = 30_000;

export default function Tournament({ initial, cafe }) {
  const [t, setT] = useState(initial);
  const over = t.canceled || t.phase === "completed";

  const reload = useCallback(async (fresh = false) => {
    try {
      setT((await secureCall("tournament.view", { id: initial.id, fresh })).tournament);
    } catch {} // the next try may work; what is on screen stays
  }, [initial.id]);

  // Bracket and places move while people watch on their phones at the cafe.
  useEffect(() => {
    if (over) return undefined;
    const tick = () => document.visibilityState === "visible" && reload();
    const timer = setInterval(tick, REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [over, reload]);

  // Which tournaments people look at, by game and host type. Entries follow as tournament_entry_sent.
  useEffect(() => {
    track("Tournament Viewed", { event_id: initial.id, game: initial.game, phase: initial.phase, by_host: initial.organized, paid: initial.fee > 0 });
  }, [initial.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = statusLine(t);
  const presenter = t.sponsors.find((s) => s.main);
  const winners = t.teams.filter((x) => x.finalRank).sort((a, b) => a.finalRank - b.finalRank);
  const maps = cafe && (cafe.lat && cafe.lng ? `https://www.google.com/maps/dir/?api=1&destination=${cafe.lat},${cafe.lng}` : cafe.address && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${t.cafe} ${cafe.address}`)}`);

  return (
    <div className="mt-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-white/60">
            <span className={cx("font-semibold", status.tone === "live" ? "text-[#ff6aa6]" : status.tone === "open" ? "text-emerald-300" : status.tone === "warn" ? "text-amber-200" : "text-white/70")}>{status.text}</span>
            {" · "}{gameName(t.game)}{" · "}
            {cafe ? <Link href={cafe.href} className="text-white underline-offset-4 hover:underline">{t.cafe}</Link>
              : t.host?.verified ? <Link href={organizerPath(t.host.slug)} className="inline-flex items-center gap-1 text-white underline-offset-4 hover:underline">{t.cafe}<BadgeCheck className="h-4 w-4 text-sky-400" aria-label="Verified host" /></Link> : t.cafe}
          </p>
          <h1 className="mt-2 break-words font-display text-[clamp(2.2rem,4.4vw,3.75rem)] uppercase leading-[0.95] text-white">{t.title}</h1>
          {presenter && <p className="mt-3 text-[15px] text-white/60">Presented by <span className="font-semibold text-white">{presenter.name}</span></p>}
        </div>
        <div className="shrink-0"><ShareMenu title={t.title} text={`${t.title}, ${gameName(t.game)} ${t.organized ? "by" : "at"} ${t.cafe}, ${when(t.startAt)}`} /></div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
        <aside className="order-1 min-w-0 lg:order-2 lg:self-start" id="enter">
          {t.canceled ? <CanceledCard t={t} /> : <EntryCard t={t} reload={reload} />}
        </aside>

        <div className="order-2 min-w-0 space-y-10 lg:order-1">
          {winners.length > 0 && (
            <Block title="Results">
              <ol className="space-y-2">
                {winners.map((w) => {
                  const prize = t.prizes.find((p) => p.rank === w.finalRank);
                  return (
                    <li key={w.id} className={cx("flex items-center gap-4 rounded-[20px] border px-5 py-4", w.finalRank === 1 ? "border-[#ffd23d]/40 bg-[#ffd23d]/[0.07]" : "border-white/[0.08] bg-[#0e0e12]")}>
                      <span className="w-9 font-display text-2xl text-white">{place(w.finalRank)}</span>
                      <span className="min-w-0 flex-1 truncate text-[17px] font-semibold text-white">{w.name}</span>
                      {prize && <span className="text-right text-sm text-white/70">{prizeText(prize)}
                        {t.paidPrizes && <span className={cx("block text-xs", t.paidPrizes[w.finalRank] ? "text-emerald-300" : "text-amber-200")}>{{ confirmed: "Received", paid: "Paid by the host" }[t.paidPrizes[w.finalRank]] || "Not paid yet"}</span>}</span>}
                    </li>
                  );
                })}
              </ol>
            </Block>
          )}

          {t.news?.length > 0 && !t.canceled && (
            <Block title="From the host">
              <ul className="space-y-2">{t.news.slice(0, 5).map((n) => <li key={n.at} className="rounded-[20px] border border-white/[0.08] bg-[#0e0e12] px-5 py-3.5"><p className="whitespace-pre-line break-words text-[15px] leading-6 text-white/85">{n.text}</p><p className="mt-1 text-xs text-white/60">{when(n.at)}</p></li>)}</ul>
            </Block>
          )}

          {t.banner && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={t.banner} alt="" className="aspect-[1200/630] w-full rounded-[28px] border border-white/[0.08] object-cover" />
          )}

          <dl className="grid grid-cols-2 overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#0e0e12] sm:grid-cols-4">
            {[
              [CalendarDays, "Starts", when(t.startAt)],
              [Banknote, "Entry", entryText(t)],
              [Swords, "Format", `${t.points ? "Points table" : "Knockout"}, ${t.solo ? "solo" : t.organized && t.points ? `teams of ${t.teamSize}` : `${t.teamSize} v ${t.teamSize}`}`],
              [Users, t.solo ? "Players" : "Teams", t.places ? `${t.entries} of ${t.places}` : String(t.entries)],
            ].map(([Icon, name, value], i) => (
              <div key={name} className={cx("p-4 sm:p-5", i % 2 && "border-l border-white/[0.08]", i > 1 && "border-t border-white/[0.08] sm:border-t-0", i === 2 && "sm:border-l")}>
                <dt className="flex items-center gap-2 text-[13px] text-white/50"><Icon className="h-4 w-4" aria-hidden /> {name}</dt>
                <dd className="mt-1.5 text-[15px] font-medium text-white">{value}</dd>
              </div>
            ))}
          </dl>

          {t.matches.length > 0 && <Block title="Bracket"><Bracket matches={t.matches} /></Block>}
          {t.stages?.length > 0 && <Block title="Tables"><StageTables stages={t.stages} /></Block>}
          {t.points && !t.stages?.length && t.teams.some((x) => x.points) && !winners.length && <Block title="Points so far"><Points teams={t.teams} /></Block>}

          {t.prizes.length > 0 && !winners.length && (
            <Block title="Prizes">
              <ul className="divide-y divide-white/[0.08] rounded-[24px] border border-white/[0.08] bg-[#0e0e12] px-5">
                {t.prizes.map((p) => (
                  <li key={p.rank} className="flex items-center gap-4 py-3.5 text-[15px]">
                    <Trophy className={cx("h-4 w-4", ["text-[#ffd23d]", "text-zinc-300", "text-orange-400"][p.rank - 1] || "text-white/40")} aria-hidden />
                    <span className="w-10 text-white/60">{place(p.rank)}</span><span className="font-medium text-white">{prizeText(p)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[13px] text-white/50">Prizes are given by {t.sponsor || t.cafe}, not by Hash.{t.host?.verified && " This page shows when each prize is paid."}</p>
            </Block>
          )}

          {t.sponsors.length > 0 && <Block title="Sponsors"><Sponsors t={t} /></Block>}

          {t.open && !t.canceled && <Block title="How it works"><HowItWorks t={t} /></Block>}

          {t.description && <Block title="About"><p className="whitespace-pre-line text-[15px] leading-7 text-white/75">{t.description}</p></Block>}

          {(t.rules || t.server || t.maps.length > 0 || t.scoring) && (
            <Block title="Rules">
              {t.rules && <p className="whitespace-pre-line text-[15px] leading-7 text-white/75">{t.rules}</p>}
              {(t.server || t.maps.length > 0) && <p className="mt-3 text-sm text-white/55">{[t.server && `Server: ${t.server}`, t.maps.length && `Maps: ${t.maps.join(", ")}`].filter(Boolean).join(". ")}</p>}
              {t.points && t.scoring && <p className="mt-3 text-sm leading-6 text-white/55">Points from first place down: {t.scoring.placement.join(", ")}. Each kill: {t.scoring.kill}.</p>}
            </Block>
          )}

          {t.teams.length > 0 && !t.matches.length && !t.stages?.length && !winners.length && !t.teams.some((x) => x.points) && (
            <Block title={t.solo ? "Who is playing" : "Teams"}>
              <ul className="flex flex-wrap gap-2">
                {t.teams.map((x) => <li key={x.id} className="rounded-full border border-white/10 px-3.5 py-1.5 text-sm text-white/85">{x.name}</li>)}
              </ul>
            </Block>
          )}

          {t.host && (t.venue || t.stream || t.discord) && (
            <Block title={t.online ? "Where" : "Venue"}>
              <div className="flex flex-wrap items-center gap-3 rounded-[24px] border border-white/[0.08] bg-[#0e0e12] p-5">
                {t.venue && <p className="flex min-w-0 gap-3 text-[15px] leading-6 text-white/80"><MapPin className="mt-1 h-4 w-4 shrink-0 text-white/40" aria-hidden />{t.venue}</p>}
                {!t.venue && <p className="text-[15px] text-white/80">Played online</p>}
                <span className="ml-auto flex flex-wrap gap-2">
                  {t.venue && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.venue)}`} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "ghost", size: "sm" })}><Navigation className="h-4 w-4" aria-hidden /> Directions</a>}
                  {t.stream && <a href={t.stream} target="_blank" rel="noopener noreferrer nofollow" className={buttonClass({ variant: "ghost", size: "sm" })}>Watch the stream</a>}
                  {t.discord && <a href={t.discord} target="_blank" rel="noopener noreferrer nofollow" className={buttonClass({ variant: "ghost", size: "sm" })}>Join the Discord</a>}
                </span>
              </div>
            </Block>
          )}

          {cafe && (
            <Block title="Where">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-white/[0.08] bg-[#0e0e12] p-5">
                <address className="flex min-w-0 gap-3 text-[15px] not-italic leading-6 text-white/70">
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-white/40" aria-hidden />
                  <span><Link href={cafe.href} className="block font-medium text-white hover:underline">{t.cafe}</Link>{cafe.address}</span>
                </address>
                {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "ghost", size: "sm" })}><Navigation className="h-4 w-4" aria-hidden /> Directions</a>}
              </div>
            </Block>
          )}
        </div>
      </div>
    </div>
  );
}

/** Logos sit on white, because most brand logos are drawn for it. */
function Sponsors({ t }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {t.sponsors.map((s) => {
        const body = (
          <>
            {s.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <span className="flex h-20 items-center justify-center bg-white p-3"><img src={s.logo} alt="" loading="lazy" className="max-h-full max-w-full object-contain" /></span>
            )}
            <span className={cx("flex flex-1 items-center justify-center px-3 text-center font-medium text-white", s.logo ? "py-2.5 text-[13px]" : "min-h-20 py-3 text-[15px]")}>{s.name}</span>
          </>
        );
        const box = "flex h-full flex-col overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#0e0e12]";
        return (
          <li key={s.name}>
            {s.url
              ? <a href={s.url} target="_blank" rel="sponsored noopener noreferrer" onClick={() => track("Tournament Sponsor Opened", { event_id: t.id, sponsor: s.name })} className={cx(box, "transition hover:border-white/25")}>{body}</a>
              : <div className={box}>{body}</div>}
          </li>
        );
      })}
    </ul>
  );
}

function Block({ title, children }) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold tracking-tight text-white">{title}</h2>
      {children}
    </section>
  );
}

function CanceledCard({ t }) {
  return (
    <Panel>
      <h2 className="text-xl font-semibold text-white">This tournament was canceled</h2>
      <p className="mt-2 text-[15px] leading-7 text-white/70">{t.cancelReason || `${t.cafe} canceled this tournament.`}</p>
      {t.fee > 0 && <p className="mt-2 text-sm text-white/55">If you paid the entry fee, {t.cafe} returns it. {t.organized ? "Ask them for it." : "Ask at the counter."}</p>}
      <Link href="/tournaments" className={buttonClass({ className: "mt-5" })}>Other tournaments</Link>
    </Panel>
  );
}

/** Entering, the player's own entry, or why entries are closed. */
function EntryCard({ t, reload }) {
  const { user, ready } = useAuth();
  const requireLogin = useRequireLogin();
  const [entry, setEntry] = useState(undefined); // undefined while loading, null when not entered
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [invite, setInvite] = useState("");
  const [looking, setLooking] = useState(false); // the invite is for a team that is newer than this copy of the page
  const running = useRef(false);

  useEffect(() => {
    const id = (new URLSearchParams(window.location.search).get("team_id") || "").toLowerCase();
    setInvite(id);
    if (id && !t.teams.some((x) => x.id === id)) {
      setLooking(true);
      reload(true).finally(() => setLooking(false));
    }
    // Only for the link that was opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(() => secureCall("tournament.entry", { id: t.id }).then((d) => setEntry(d.entry)), [t.id]);
  useEffect(() => {
    if (!user) {
      setEntry(undefined);
      return;
    }
    // `t` changes on every refresh, so payment and check-in follow the counter.
    load().catch((e) => setEntry((old) => { if (old === undefined) setError(e.message); return old; }));
  }, [user, load, t]);

  const act = async (name, args = {}) => {
    if (running.current) return false;
    running.current = true;
    setBusy(name);
    setError("");
    try {
      const data = await secureCall(`tournament.${name}`, { id: t.id, ...args });
      setEntry(data.entry);
      // The gateway sends its own "Tournament Entered" to Segment; this one lets Google Analytics tie the entry to the visit.
      if (name === "enter" || name === "join") siteTrack(name === "enter" ? "tournament_entry_sent" : "tournament_team_joined_web", { event_id: t.id, game: t.game, paid: t.fee > 0, platform: "web" });
      reload(true);
      return true;
    } catch (e) {
      setError(e.message);
      load().catch(() => {});
      return false;
    } finally {
      running.current = false;
      setBusy("");
    }
  };

  const problem = error && <div className="mt-4"><Notice>{error}</Notice></div>;
  if (!ready || looking || (user && entry === undefined && !error)) return <Panel><Spinner label="Loading your entry" /></Panel>;
  if (entry) return <Panel><MyEntry t={t} entry={entry} act={act} busy={busy} />{problem}</Panel>;

  const team = invite && t.teams.find((x) => x.id === invite);
  const drawn = t.matches.length > 0 || t.stages?.length > 0;
  const canJoin = team && !t.solo && t.phase !== "completed" && !drawn;
  if (!canJoin && !t.open) {
    return (
      // On a phone the results come first, and the line above the title already says "Finished".
      <Panel className={t.phase === "completed" && !problem ? "hidden lg:block" : ""}>
        <h2 className="text-xl font-semibold text-white">{t.phase === "completed" ? "This tournament is over" : t.spotsLeft === 0 ? "All places are taken" : "Online entries are closed"}</h2>
        <p className="mt-2 text-[15px] leading-7 text-white/70">{t.phase === "completed" ? "See the results on this page." : t.organized ? `${t.cafe} no longer takes teams here.` : `Ask at ${t.cafe} if a team drops out or walk-ins are still possible.`}</p>
        <Link href="/tournaments" className={buttonClass({ variant: "subtle", className: "mt-5" })}>Other tournaments</Link>
        {problem}
      </Panel>
    );
  }

  const heading = canJoin ? `Join ${team.name}` : t.solo ? "Enter this tournament" : "Enter your team";
  return (
    <Panel>
      <h2 className="text-xl font-semibold text-white">{heading}</h2>
      <p className="mt-1.5 text-sm leading-6 text-white/60">
        {canJoin ? "Your teammate invited you." : `Online entries close ${when(t.closesAt)}.`}
        {t.fee > 0 && !canJoin && ` ${t.organized ? `You pay ${entryText(t)} straight to ${t.cafe} after you enter, not to Hash.` : `Pay ${entryText(t)} at the cafe. Your place is confirmed when the cafe marks it paid.`}`}
        {t.approval && !canJoin && ` ${t.cafe} checks each entry before it is confirmed.`}
      </p>
      {invite && !team && <div className="mt-4"><Notice>The team in your link is not entered any more. Ask your teammate for a new link.</Notice></div>}
      {!user ? (
        <Button size="lg" variant="accent" className="mt-5 w-full" onClick={() => { track("Tournament Sign In", { event_id: t.id }); requireLogin(); }}>
          Sign in to {canJoin ? "join" : "enter"}
        </Button>
      ) : canJoin ? (
        <Button size="lg" variant="accent" className="mt-5 w-full" loading={busy === "join"} onClick={() => act("join", { teamId: team.id })}>Join {team.name}</Button>
      ) : (
        <EnterForm t={t} user={user} busy={busy === "enter"} onEnter={(args) => act("enter", args)} />
      )}
      {problem}
    </Panel>
  );
}

/** What happens after entering, for this very tournament. */
function HowItWorks({ t }) {
  const who = t.solo ? "you" : "your team", prize = t.prizes.length > 0;
  const steps = [
    t.solo ? "Sign in and enter with your name and phone number." : "One player signs in, enters the team and sends the invite link to the others.",
    t.fee > 0 && (t.organized ? `Pay ${entryText(t)} straight to ${t.cafe}. The payment details appear after you enter.` : `Pay ${entryText(t)} at ${t.cafe}.`),
    (t.approval || t.fee > 0) && `${t.cafe} confirms ${who}. This page then says that your place is safe.`,
    t.online ? `Be online on ${when(t.startAt)}. Your matches and room details appear on this page.`
      : `Come to ${t.venue || t.cafe} on ${when(t.startAt)}${t.organized ? " and show your pass at the gate. Each player has one" : ""}.`,
    `Play. ${t.points ? "The points table" : "The bracket"} on this page is updated after each match.`,
    t.organized ? `See the results here.${prize ? ` Winners tell ${t.cafe} where to send the prize.` : ""} If something is wrong, open a dispute from your entry.` : `See the results here.${prize ? ` ${t.cafe} gives the prizes.` : ""}`,
  ].filter(Boolean);
  return (
    <ol className="space-y-3">
      {steps.map((step, i) => <li key={step} className="flex gap-4 text-[15px] leading-7 text-white/75"><span className="w-5 shrink-0 text-right font-semibold text-white">{i + 1}</span>{step}</li>)}
    </ol>
  );
}

function EnterForm({ t, user, busy, onEnter }) {
  const [name, setName] = useState(t.solo ? user.handle || user.name || "" : "");
  const [phone, setPhone] = useState("");
  const [mates, setMates] = useState([]);
  const [errors, setErrors] = useState({});
  const extra = t.maxTeamSize - 1;
  const seats = Array.from({ length: extra }, (_, i) => mates[i] || "");

  const submit = (e) => {
    e.preventDefault();
    const digits = phone.replace(/[\s()-]/g, "");
    const next = {
      ...(name.trim() ? {} : { name: t.solo ? "Enter your name" : "Enter a team name" }),
      ...((!digits && user.phone) || /^\+?[0-9]{10,15}$/.test(digits) ? {} : { phone: "Enter a phone number with at least 10 digits" }),
    };
    setErrors(next);
    if (!Object.keys(next).length) onEnter({ team: name.trim(), phone: digits, players: seats.map((s) => s.trim()).filter(Boolean) });
  };

  return (
    <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
      <Field label={t.solo ? "Name to show in the bracket" : "Team name"} error={errors.name}>
        <Input value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(errors.name)} />
      </Field>
      <Field label="Your phone number" hint={`Only ${t.cafe} sees it, to call you on the day.${user.phone ? " Leave empty to use the number on your account." : ""}`} error={errors.phone}>
        <Input type="tel" inputMode="tel" autoComplete="tel" maxLength={18} placeholder={user.phone || ""} value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={Boolean(errors.phone)} />
      </Field>
      {extra > 0 && (
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-white/70">Teammates (optional)</legend>
          <div className="space-y-2">
            {seats.map((value, i) => (
              <Input key={i} aria-label={`Teammate ${i + 1}`} placeholder={`Player ${i + 2}${i + 2 > t.teamSize ? " (substitute)" : ""}`} maxLength={60} value={value}
                onChange={(e) => setMates(seats.map((s, n) => (n === i ? e.target.value : s)))} />
            ))}
          </div>
          <p className="mt-2 text-xs leading-5 text-white/50">You can also enter now and send them a link to join.</p>
        </fieldset>
      )}
      <Button type="submit" size="lg" variant="accent" className="w-full" loading={busy}>{t.solo ? "Enter" : "Enter team"}</Button>
      <p className="text-xs leading-5 text-white/50">By entering you accept the rules on this page. {t.cafe} runs this tournament.</p>
    </form>
  );
}

const playsIn = (stage, teamId) => stage.groups.some((g) => g.rows.some((r) => r.id === teamId));

function MyEntry({ t, entry, act, busy }) {
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  if (entry.status === "canceled") {
    return (<><h2 className="text-xl font-semibold text-white">{entry.team} is not playing</h2><p className="mt-2 text-[15px] leading-7 text-white/70">{t.cafe} took this entry out. {t.organized ? "Ask them" : "Ask at the counter"} if this is wrong.</p></>);
  }
  const over = t.phase === "completed";
  const result = t.teams.find((x) => x.id === entry.teamId)?.finalRank;
  const link = `${origin}${cupPath(t.id)}?team_id=${entry.teamId}`;
  const upcoming = t.matches.find((m) => !m.winner && (m.a === entry.teamId || m.b === entry.teamId));
  const lost = t.matches.some((m) => m.winner && !m.bye && m.winner !== entry.teamId && (m.a === entry.teamId || m.b === entry.teamId));
  const rival = upcoming && (upcoming.a === entry.teamId ? upcoming.bName : upcoming.aName);
  const line = over ? (result ? `You finished ${place(result)}.` : "Thanks for playing.")
    : lost ? "You are out of the knockout. Good game."
    : upcoming ? (rival ? `Your next match is against ${rival}.` : "You are through. Your next opponent is not decided yet.")
    : t.matches.some((m) => m.winner === entry.teamId) ? `You won your last match. ${t.cafe} publishes the results soon.`
    : entry.waiting ? `${t.cafe} is checking your entry. This page tells you when you are in.`
    : t.organized && entry.due > 0 ? entry.captain ? `Pay ${inr(entry.due)} straight to ${t.cafe}. They confirm your place when they have it.` : `Your captain pays ${inr(entry.due)} to ${t.cafe}. They confirm your place when they have it.`
    : t.stages?.length ? (playsIn(t.stages[t.stages.length - 1], entry.teamId) ? (entry.rooms.some((r) => !r.finished) ? "Your matches are below." : "You are in the draw. Your next matches appear here.")
      : playsIn(t.stages[0], entry.teamId) ? "Your team did not go through. Good game." : `Your team is not in the draw. Ask ${t.cafe} if this is wrong.`)
    : entry.checkedIn ? `You are checked in. ${t.organized && t.points ? "Your group appears here when it is drawn." : `The bracket appears here when the ${t.organized ? "host" : "cafe"} makes it.`}`
    : entry.due > 0 ? `Pay ${inr(entry.due)} at ${t.cafe} to confirm your place.`
    : t.points && t.phase === "live" ? "Points show here as the cafe enters them."
    : t.organized ? `${t.online ? "Be online" : "Be at the venue"} on ${when(t.startAt)}. Your matches and rooms appear here.`
    : `Be at ${t.cafe} on ${when(t.startAt)}.`;

  return (
    <>
      <p className="flex items-center gap-2 text-sm font-medium text-emerald-300"><Check className="h-4 w-4" aria-hidden />{entry.waiting ? "Entered, waiting for the host" : entry.due > 0 ? "Entered, not paid yet" : "You are in"}</p>
      <h2 className="mt-1 break-words text-2xl font-semibold tracking-tight text-white">{entry.team}</h2>
      <p className="mt-2 text-[15px] leading-7 text-white/75">{line}</p>

      {entry.canCheckIn && <Button size="lg" variant="accent" className="mt-4 w-full" loading={busy === "checkIn"} onClick={() => act("checkIn")}>{t.online ? "Check in" : t.organized ? "I am at the venue, check in" : "I am at the cafe, check in"}</Button>}

      {t.organized && <>
        {entry.payQr && entry.due > 0 && (
          <figure className="mt-4 rounded-2xl bg-white p-3 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={entry.payQr} alt={`Payment QR of ${t.cafe}`} className="mx-auto max-h-64 w-auto" />
            <figcaption className="mt-2 text-xs text-black/60">Pay {t.cafe} directly. Hash does not take or hold this money.</figcaption>
          </figure>
        )}
        {(entry.passUrl || entry.entryUrl) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {entry.passUrl && <a href={entry.passUrl} className={buttonClass({ size: "sm" })}>Open my pass</a>}
            {entry.entryUrl && <a href={entry.entryUrl} className={buttonClass({ size: "sm", variant: entry.passUrl ? "subtle" : undefined })}>{entry.due > 0 ? `Pay ${inr(entry.due)}` : "Team passes and help"}</a>}
          </div>
        )}
        <PrizePanel t={t} entry={entry} act={act} busy={busy} />
        <MatchPanel t={t} entry={entry} act={act} busy={busy} />
        <RoomsPanel entry={entry} />
      </>}

      {!entry.solo && (
        <div className="mt-5 border-t border-white/[0.08] pt-4">
          <h3 className="text-sm font-medium text-white/60">Players</h3>
          <ul className="mt-2 space-y-1 text-[15px] text-white">{[...entry.players, ...entry.guests].map((p, i) => <li key={`${p}-${i}`}>{p}</li>)}</ul>
          {entry.openSeats > 0 && !over && !t.matches.length && !t.stages?.length && (
            <div className="mt-4 space-y-2">
              <p className="text-sm text-white/60">Send this to your teammates so they are in the team too.</p>
              <div className="flex flex-wrap gap-2">
                <a className={buttonClass({ size: "sm" })} target="_blank" rel="noopener noreferrer"
                  href={`https://wa.me/?text=${encodeURIComponent(`Join my team ${entry.team} for ${t.title} ${t.organized ? "by" : "at"} ${t.cafe}: ${link}`)}`}>Invite on WhatsApp</a>
                <Button size="sm" variant="subtle" onClick={async () => {
                  try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
                }}>{copied ? "Copied" : "Copy link"}</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {entry.canLeave && !over && (
        <div className="mt-5 border-t border-white/[0.08] pt-4">
          {sure ? (
            <div className="flex flex-wrap items-center gap-2 text-sm text-white/75">
              <span className="mr-auto">{entry.solo || entry.players.length === 1 ? "Give up your place?" : "Leave this team?"}</span>
              <Button size="sm" variant="danger" loading={busy === "leave"} onClick={async () => { await act("leave"); setSure(false); }}>Yes</Button>
              <Button size="sm" variant="subtle" onClick={() => setSure(false)}>No</Button>
            </div>
          ) : <button type="button" className="text-sm text-white/55 underline underline-offset-4 hover:text-white" onClick={() => setSure(true)}>I cannot play</button>}
        </div>
      )}
    </>
  );
}

/** The lines from a match to the one its winner plays next. */
const bracketLines = (round, slot, rounds) => cx(
  round > 0 && "before:absolute before:right-full before:top-1/2 before:w-4 before:border-t before:border-white/25",
  round < rounds - 1 && "after:absolute after:left-full after:h-1/2 after:w-4 after:border-r after:border-white/25",
  round < rounds - 1 && (slot % 2 ? "after:bottom-1/2 after:rounded-br-lg after:border-b" : "after:top-1/2 after:rounded-tr-lg after:border-t"),
);

function Bracket({ matches }) {
  const last = Math.max(...matches.map((m) => m.round));
  const rounds = Array.from({ length: last }, (_, i) => matches.filter((m) => m.round === i + 1).sort((a, b) => a.number - b.number));
  const row = (m, id, name, score) => (
    <span className={cx("flex items-center justify-between gap-3 px-4 py-2 text-[14px]", m.winner && m.winner === id ? "font-semibold text-white" : m.winner || !id ? "text-white/55" : "text-white/85")}>
      <span className="truncate">{name || "To be decided"}</span>
      <span className="flex items-center gap-1.5 tabular-nums">{score ?? ""}{m.winner && m.winner === id && <Check className="h-3.5 w-3.5 text-emerald-300" aria-label="Won" />}</span>
    </span>
  );
  return (
    <div className="flex gap-8 overflow-x-auto pb-2" tabIndex={0} role="region" aria-label="Bracket">
      {rounds.map((round, i) => (
        <div key={i} className="flex min-w-[210px] max-w-[360px] flex-1 flex-col">
          <h3 className="mb-3 text-[13px] font-medium text-white/50">{roundName(i + 1, last)}</h3>
          <ul className="grid flex-1 auto-rows-fr">
            {round.map((m, slot) => (
              <li key={m.id} className={cx("relative flex flex-col justify-center py-1.5", bracketLines(i, slot, last))}><div className="divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0e0e12]">
                {m.bye ? <span className="block px-4 py-2 text-[14px] text-white/85">{m.aName || m.bName}<span className="block text-xs text-white/50">Goes to the next round</span></span>
                  : <>{row(m, m.a, m.aName, m.aScore)}{row(m, m.b, m.bName, m.bScore)}</>}
              </div></li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Points({ teams }) {
  return (
    <ol className="divide-y divide-white/[0.08] rounded-[24px] border border-white/[0.08] bg-[#0e0e12] px-5">
      {[...teams].sort((a, b) => b.points - a.points).map((x, i) => (
        <li key={x.id} className="flex items-center gap-4 py-3 text-[15px] text-white">
          <span className="w-6 tabular-nums text-white/50">{i + 1}</span><span className="min-w-0 flex-1 truncate font-medium">{x.name}</span><span className="tabular-nums">{x.points}</span>
        </li>
      ))}
    </ol>
  );
}
