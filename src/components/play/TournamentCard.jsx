import Link from "@/components/SiteLink";
import { Trophy } from "lucide-react";
import { cupPath, entryText, gameName, prizeText, statusLine, when } from "@/lib/tournaments";

const TONE = {
  live: "bg-[#ff3d8b] text-white", open: "bg-emerald-500/20 text-emerald-200", warn: "bg-amber-400/20 text-amber-100", muted: "bg-black/60 text-white/70",
};

/** Server-safe. `cafe` off on the own page of a cafe or an organizer. */
export default function TournamentCard({ t, cafe = true }) {
  const status = statusLine(t);
  const first = t.prizes.find((p) => p.rank === 1);
  return (
    <Link href={cupPath(t.id)} className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0e0e12] transition duration-300 hover:-translate-y-0.5 hover:border-white/20">
      <div className="relative aspect-[1200/630] overflow-hidden bg-gradient-to-br from-[#2a0838] via-black to-[#3b1a0a]">
        {t.banner ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.banner} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <span className="flex h-full items-center justify-center px-6 text-center font-display text-4xl uppercase leading-none text-white/90">{gameName(t.game)}</span>
        )}
        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[12px] font-medium backdrop-blur-md ${TONE[status.tone]}`}>{status.text}</span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <p className="text-[13px] text-[#ff9a3d]">{when(t.startAt)}</p>
        <h3 className="text-lg font-semibold leading-snug tracking-tight text-white">{t.title}</h3>
        <p className="text-[14px] text-white/55">{[gameName(t.game), cafe ? t.cafe : null].filter(Boolean).join(" · ")}</p>
        <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-[14px] text-white/80">
          <span>{t.fee > 0 ? `Entry ${entryText(t)}` : "Free entry"}</span>
          {first && <span className="inline-flex items-center gap-1.5"><Trophy className="h-4 w-4 text-[#ffd23d]" aria-hidden />{prizeText(first)}</span>}
          {t.places && t.phase === "upcoming" && !t.canceled && <span className="text-white/50">{t.entries} of {t.places} {t.solo ? "players" : "teams"}</span>}
        </p>
      </div>
    </Link>
  );
}
