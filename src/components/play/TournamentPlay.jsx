"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, Trophy } from "lucide-react";
import { place, prizeText, when } from "@/lib/tournaments";
import { Button, Field, Input, Notice, cx } from "./ui";

/* What a team needs while it plays in a tournament of an esports organizer: rooms, results and its prize. */

const box = "mt-4 rounded-2xl border border-white/[0.1] bg-white/[0.03] p-4";

function Secret({ label, value }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" aria-label={`Copy ${label} ${value}`} className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-white/[0.12] bg-black/40 px-3 py-2 text-left hover:border-white/30"
      onClick={async () => { try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} }}>
      <span className="min-w-0"><span className="block text-[11px] text-white/50">{label}</span><span className="block break-all font-mono text-[15px] text-white">{value}</span></span>
      {copied ? <Check className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden /> : <Copy className="h-4 w-4 shrink-0 text-white/40" aria-hidden />}
    </button>
  );
}

function Room({ room, waiting }) {
  if (!room.roomId) return <p className="mt-2 text-[13px] text-white/50">{waiting}</p>;
  return <div className="mt-2.5 flex flex-wrap gap-2"><Secret label="Room ID" value={room.roomId} />{room.password && <Secret label="Password" value={room.password} />}</div>;
}

export function RoomsPanel({ entry }) {
  if (!entry.rooms.length) return null;
  const open = entry.rooms.filter((r) => !r.finished), done = entry.rooms.filter((r) => r.finished);
  const name = (r) => [r.group && r.stage === "Groups" ? "" : r.stage, r.group, `match ${r.number}`].filter(Boolean).join(", ");
  return (
    <section className="mt-5 border-t border-white/[0.08] pt-4" aria-label="Your matches">
      <h3 className="text-sm font-medium text-white/60">Your matches</h3>
      {open.map((r, i) => (
        <div key={name(r)} className={cx(box, r.roomId && "border-emerald-400/40")}>
          <p className="text-[15px] font-medium text-white">{name(r)}</p>
          <p className="text-[13px] text-white/60">{[r.at && when(r.at), r.map, `your slot is ${r.slot}`].filter(Boolean).join(" · ")}</p>
          {(r.roomId || i === 0) && <Room room={r} waiting="The room ID appears here when the host opens the room." />}
        </div>
      ))}
      {done.length > 0 && (
        <ul className="mt-3 space-y-1 text-[14px] text-white/70">
          {done.map((r) => <li key={name(r)} className="flex justify-between gap-3"><span>{name(r)}</span><span className="tabular-nums text-white">{r.placement ? `${place(r.placement)}, ${r.kills} ${r.kills === 1 ? "kill" : "kills"}, ${r.points} pts` : "Did not play"}</span></li>)}
        </ul>
      )}
    </section>
  );
}

/** The open knockout match: room, then the captain says who won. The other captain or the host confirms. */
export function MatchPanel({ t, entry, act, busy }) {
  const m = entry.match;
  const [form, setForm] = useState(null); // null, "report" or "dispute"
  const [won, setWon] = useState(null);
  const [scores, setScores] = useState({ us: "", them: "" });
  const [extra, setExtra] = useState("");
  const [problem, setProblem] = useState("");
  if (!m) return null;
  const base = { matchId: m.id, teamId: entry.teamId };
  const close = () => { setForm(null); setProblem(""); setExtra(""); };
  const report = async (e) => {
    e.preventDefault();
    const { us, them } = scores;
    if (won === null) return setProblem("Choose who won.");
    if (Boolean(us) !== Boolean(them)) return setProblem("Enter both scores, or leave both empty.");
    if (us && (won ? Number(us) <= Number(them) : Number(us) >= Number(them))) return setProblem("The scores do not fit the winner you chose.");
    if (extra && !/^https:\/\/\S+$/i.test(extra.trim())) return setProblem("The proof link must start with https://");
    const [a, b] = m.side === "a" ? [us, them] : [them, us];
    if (await act("report", { ...base, winnerId: won ? entry.teamId : m.rivalId, a: a ? Number(a) : null, b: b ? Number(b) : null, proof: extra.trim() })) close();
    return undefined;
  };
  const dispute = async (e) => {
    e.preventDefault();
    if (extra.trim().length < 3) return setProblem("Tell the host what is wrong.");
    if (await act("dispute", { ...base, reason: extra.trim() })) close();
    return undefined;
  };
  return (
    <section className={cx(box, m.roomId && "border-emerald-400/40")} aria-label="Your match">
      <p className="text-[15px] font-medium text-white">{m.rival ? `Against ${m.rival}` : "Next opponent not decided yet"}</p>
      <p className="text-[13px] text-white/60">{[m.at && when(m.at), m.map, m.server].filter(Boolean).join(" · ") || "The time appears here."}</p>
      {m.rival && <Room room={m} waiting="The room or lobby code appears here when the host opens it." />}
      {m.mine && <p className="mt-3 text-[13px] text-amber-200">You reported that you {m.mine.won ? "won" : "lost"}. {m.rivalReported ? "The other team reported too. The host decides if you do not agree." : "Waiting for the other captain or the host."}</p>}
      {!m.mine && m.rivalReported && <p className="mt-3 text-[13px] text-amber-200">The other captain sent a result. Send yours to confirm it.</p>}
      {m.canReport && !form && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setForm("report")}>{m.mine ? "Change the result" : "Send the result"}</Button>
          <Button size="sm" variant="subtle" onClick={() => setForm("dispute")}>Something is wrong</Button>
        </div>
      )}
      {form === "report" && (
        <form className="mt-4 space-y-3" onSubmit={report} noValidate>
          <div role="group" aria-label="Who won?" className="flex gap-2">
            {[[true, "We won"], [false, "They won"]].map(([value, label]) => <Button key={label} type="button" size="sm" variant={won === value ? undefined : "subtle"} aria-pressed={won === value} onClick={() => { setWon(value); setProblem(""); }}>{label}</Button>)}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[["us", "Your score"], ["them", "Their score"]].map(([key, label]) => <Field key={key} label={label}><Input inputMode="numeric" maxLength={4} value={scores[key]} onChange={(e) => setScores({ ...scores, [key]: e.target.value.replace(/\D/g, "") })} /></Field>)}
          </div>
          <Field label="Link to a screenshot (optional)"><Input type="url" maxLength={500} placeholder="https://" value={extra} onChange={(e) => setExtra(e.target.value)} /></Field>
          {problem && <Notice>{problem}</Notice>}
          <div className="flex gap-2"><Button size="sm" type="submit" loading={busy === "report"}>Send</Button><Button size="sm" type="button" variant="subtle" onClick={close}>Cancel</Button></div>
        </form>
      )}
      {form === "dispute" && (
        <form className="mt-4 space-y-3" onSubmit={dispute} noValidate>
          <Field label="What is wrong?" hint={`${t.cafe} reads this and decides.`}><Input maxLength={500} value={extra} onChange={(e) => setExtra(e.target.value)} /></Field>
          {problem && <Notice>{problem}</Notice>}
          <div className="flex gap-2"><Button size="sm" type="submit" loading={busy === "dispute"}>Send to the host</Button><Button size="sm" type="button" variant="subtle" onClick={close}>Cancel</Button></div>
        </form>
      )}
    </section>
  );
}

export function PrizePanel({ t, entry, act, busy }) {
  const p = entry.prize;
  if (!p) return null;
  return (
    <section className={cx(box, "border-[#ffd23d]/40")} aria-label="Your prize">
      <p className="flex items-center gap-2 text-[15px] font-medium text-white"><Trophy className="h-4 w-4 text-[#ffd23d]" aria-hidden />Your prize: {prizeText(p)}</p>
      <p className="mt-1 text-[13px] leading-5 text-white/60">
        {p.confirmedAt ? "You confirmed that it arrived." : p.paidAt ? `${t.cafe} marked it as paid on ${when(p.paidAt, { time: false })}. Did it arrive?` : `${t.cafe} pays it to you directly. This page shows when they mark it as paid.`}
      </p>
      {p.canConfirm && <Button size="sm" className="mt-3" loading={busy === "prizeReceived"} onClick={() => act("prizeReceived")}>Yes, we got it</Button>}
    </section>
  );
}

export function StageTables({ stages }) {
  const [open, setOpen] = useState(stages.length - 1);
  const stage = stages[Math.min(open, stages.length - 1)];
  return (
    <div>
      {stages.length > 1 && <div className="mb-4 flex flex-wrap gap-2">{stages.map((s, i) => <button key={s.name + i} type="button" aria-pressed={s === stage} onClick={() => setOpen(i)} className={cx("rounded-full border px-4 py-1.5 text-sm", s === stage ? "border-white bg-white text-black" : "border-white/15 text-white/70 hover:border-white/40")}>{s.name}</button>)}</div>}
      <div className={cx("grid gap-5", stage.groups.length > 1 && "xl:grid-cols-2")}>
        {stage.groups.map((g) => (
          <div key={g.name} className="overflow-x-auto rounded-[24px] border border-white/[0.08] bg-[#0e0e12]">
            {stage.groups.length > 1 && <h3 className="px-5 pt-4 text-[15px] font-semibold text-white">{g.name}</h3>}
            <table className="w-full text-[14px] text-white/85">
              <thead className="text-[12px] text-white/60"><tr><th className="py-2.5 pl-5 text-left font-medium">#</th><th className="px-2 text-left font-medium">Team</th><th className="px-2 text-right font-medium">Played</th><th className="px-2 text-right font-medium">Wins</th><th className="px-2 text-right font-medium">Kills</th><th className="pr-5 text-right font-medium">Points</th></tr></thead>
              <tbody className="divide-y divide-white/[0.06]">
                {g.rows.map((r) => <tr key={r.id}><td className="py-2 pl-5 tabular-nums text-white/60">{r.played ? r.rank : "–"}</td><td className="max-w-[170px] truncate px-2 font-medium text-white">{r.name}</td><td className="px-2 text-right tabular-nums">{r.played}</td><td className="px-2 text-right tabular-nums">{r.wins}</td><td className="px-2 text-right tabular-nums">{r.kills}</td><td className="pr-5 text-right font-semibold tabular-nums text-white">{r.points}</td></tr>)}
              </tbody>
            </table>
            {g.matches.some((m) => !m.finished) && (
              <ul className="space-y-1 border-t border-white/[0.06] px-5 py-3 text-[13px] text-white/55">
                {g.matches.filter((m) => !m.finished).map((m) => <li key={m.number}>{[`Match ${m.number}`, m.map, m.at && when(m.at)].filter(Boolean).join(" · ")}</li>)}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
