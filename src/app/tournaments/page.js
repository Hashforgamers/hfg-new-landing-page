import Image from "next/image";
import Link from "@/components/SiteLink";
import AppShell from "@/components/AppShell";
import JsonLd from "@/components/JsonLd";
import FaqSection from "@/components/landing/FaqSection";
import InfoCards from "@/components/landing/InfoCards";
import MaskHeading from "@/components/landing/MaskHeading";
import NavBar from "@/components/landing/NavBar";
import PageHero from "@/components/landing/PageHero";
import Parallax from "@/components/landing/Parallax";
import Reveal from "@/components/landing/Reveal";
import ScrollProgress from "@/components/landing/ScrollProgress";
import StoreButtons from "@/components/landing/StoreButtons";
import TournamentCard from "@/components/play/TournamentCard";
import { GAMES } from "@/lib/landing";
import { listOrganizers, listTournaments } from "@/lib/server/tournaments";
import { breadcrumbLd, buildPageMetadata } from "@/lib/site";
import { HOST_URL, organizerPath } from "@/lib/tournaments";
import { BadgeCheck } from "lucide-react";

export const metadata = buildPageMetadata({
  title: "Esports Tournament App in India",
  description:
    "Join esports tournaments on the Hash app: BGMI, Valorant, Free Fire, EA FC and more. Free and paid entry, squad registration, room details and live results.",
  path: "/tournaments",
  keywords: ["esports tournaments India", "esports tournament app", "online gaming tournaments in India", "gaming tournament app", "BGMI tournament app", "Free Fire tournament app", "Valorant tournament India", "free entry tournament", "free entry tournaments India", "esports tournament today", "online tournament today", "gaming tournament near me", "tournament app to earn rewards"],
});

// The cafe list below refreshes itself; the rest of the page is static.
export const revalidate = 120;

const STEPS = [
  { title: "Pick a tournament", body: "Browse upcoming and live tournaments in the Compete tab, filtered by game." },
  { title: "Register", body: "Join solo or invite your squad with a link. Free and paid entries are marked clearly." },
  { title: "Play your match", body: "Room details, schedules and brackets appear in the app before match time." },
  { title: "Climb the board", body: "Results post, rankings update and rewards land in your wallet." },
];

const FAQS = [
  {
    q: "Which games have tournaments on Hash?",
    a: "Hash runs tournaments for BGMI, Valorant, Free Fire, EA FC, Call of Duty Mobile, Clash Royale, Tekken and PC and console titles at partner cafes. The line-up changes every week, so check the Compete tab in the app for what is live.",
  },
  {
    q: "Are Hash tournaments free to enter?",
    a: "Some are free and some have an entry fee. Every tournament shows whether it is free or paid, along with the prize pool and number of slots, before you register.",
  },
  {
    q: "Can I play solo or do I need a team?",
    a: "Both. You can register solo, or create a squad and invite your teammates with a link from the app.",
  },
  {
    q: "When do I get the room ID and match details?",
    a: "Room details, the schedule and the bracket appear in the tournament page in the app before match time, so everyone in your squad sees them in one place.",
  },
  {
    q: "How do I see results and get my rewards?",
    a: "Results are posted in the app after each match, the leaderboard updates, and rewards go to your Hash wallet.",
  },
  {
    q: "Are there esports tournaments today?",
    a: "New tournaments open every week across BGMI, Free Fire, Valorant, COD Mobile and more. Open the Compete tab in the Hash app to see what is live today and register before slots fill.",
  },
  {
    q: "Is there a gaming tournament near me?",
    a: "Gaming cafes on Hash host tournaments at their venues as well as online events. Cafe tournaments with open entries are listed on this page, and you can enter from here. You can also book a PC or console at a gaming cafe near you to practise.",
  },
  {
    q: "Can I earn by streaming tournaments?",
    a: "Yes. Streamers earn HashCoins by streaming tournaments on the Hash app. You can redeem them on passes, offers and gear.",
  },
  {
    q: "Do I earn HashCoins for playing tournaments?",
    a: "Yes. Joining and finishing matches earns HashCoins on top of any prize, and you can spend them on game passes, offers and gear.",
  },
];

export default async function TournamentsPage() {
  const [cups, hosts] = await Promise.all([listTournaments({ limit: 100 }), listOrganizers()]);
  const atCafes = cups.filter((t) => !t.organized), byHosts = cups.filter((t) => t.organized);
  const next = atCafes.filter((t) => t.phase !== "completed");
  const finished = atCafes.filter((t) => t.phase === "completed").slice(0, 4);
  const hosted = [...byHosts.filter((t) => t.phase !== "completed"), ...byHosts.filter((t) => t.phase === "completed").slice(0, 4)];
  return (
    <AppShell>
      <JsonLd data={breadcrumbLd("Esports Tournaments", "/tournaments")} />
      <ScrollProgress />
      <NavBar />
      <PageHero
        eyebrow="Hash tournaments"
        heading="Esports tournaments in India"
        lines={["Compete.", "Climb. Win."]}
        body="Daily esports tournaments with real brackets, live results and rankings. Register solo or bring your squad."
        image="/images/hero-poster.jpg"
        placement="tournaments_hero"
        aside={
          <div className="mx-auto w-full max-w-[340px] -rotate-3">
            <Image
              src="/images/app/tournaments.webp"
              alt="Hash app Compete tab with a live tournament and upcoming tournaments"
              width={720}
              height={1460}
              priority
              className="h-auto w-full rounded-[28px] border-4 border-white/10 shadow-[0_40px_100px_rgba(0,0,0,0.7)]"
            />
          </div>
        }
      />
      {(hosted.length > 0 || hosts.length > 0) && (
        <section id="verified-hosts" className="bg-black px-4 pt-20 sm:px-8" aria-labelledby="t-hosts-title">
          <div className="mx-auto max-w-[1500px]">
            <h2 id="t-hosts-title" className="font-display text-5xl uppercase leading-none text-white sm:text-7xl">By verified hosts</h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/70">Esports organizers that Hash has checked. Their pages show which prizes they paid.</p>
            {hosted.length > 0 && <ul className="font-body mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{hosted.map((t) => <li key={t.id}><TournamentCard t={t} /></li>)}</ul>}
            {hosts.length > 0 && <ul className="font-body mt-8 flex flex-wrap gap-3">{hosts.slice(0, 24).map((h) => (
              <li key={h.slug}><Link href={organizerPath(h.slug)} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm text-white hover:border-white/40">{h.name}<BadgeCheck className="h-4 w-4 text-sky-400" aria-label="Verified" /></Link></li>
            ))}</ul>}
            <p className="mt-6 text-sm text-white/60">You run tournaments? <a href={HOST_URL} className="text-white underline underline-offset-4">Become a verified host</a></p>
          </div>
        </section>
      )}
      {atCafes.length > 0 && (
        <section id="cafe-tournaments" className="bg-black px-4 py-20 sm:px-8" aria-labelledby="t-cafes-title">
          <div className="mx-auto max-w-[1500px]">
            <h2 id="t-cafes-title" className="font-display text-5xl uppercase leading-none text-white sm:text-7xl">At gaming cafes</h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/70">Hosted by cafes on Hash. Enter here, play at the cafe and follow the bracket on your phone.</p>
            {next.length > 0 ? (
              <ul className="font-body mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{next.map((t) => <li key={t.id}><TournamentCard t={t} /></li>)}</ul>
            ) : <p className="mt-10 text-base text-white/70">No cafe tournament is open right now. New ones show here as cafes publish them.</p>}
            {finished.length > 0 && (
              <>
                <h3 className="mt-14 text-xl font-semibold text-white">Latest results</h3>
                <ul className="font-body mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{finished.map((t) => <li key={t.id}><TournamentCard t={t} /></li>)}</ul>
              </>
            )}
          </div>
        </section>
      )}
      <InfoCards id="tournament-steps" title="How it works" items={STEPS} />

      <section className="bg-black px-4 py-24 sm:px-8" aria-labelledby="t-games-title">
        <div className="mx-auto max-w-[1500px]">
          <MaskHeading id="t-games-title" className="font-display text-5xl uppercase leading-none text-white sm:text-7xl">
            Games on Hash
          </MaskHeading>
          <ul className="mt-12 grid grid-cols-2 border-l border-t border-white/10 lg:grid-cols-4">
            {GAMES.map((g, i) => (
              <li key={g.name} className="relative border-b border-r border-white/10">
                <Reveal delay={(i % 4) * 0.06} y={20} className="group flex h-full flex-col justify-between gap-6 p-5 transition-colors duration-300 hover:bg-[#ff3d8b] sm:p-8">
                  <span className="font-tech text-[10px] uppercase tracking-[0.2em] text-white/50 group-hover:text-black/70">{g.type}</span>
                  <h3 className="font-display text-3xl uppercase leading-none text-white group-hover:text-black sm:text-5xl">
                    <Link href={g.slug ? `/tournaments/${g.slug}` : g.href} className="after:absolute after:inset-0">{g.name}</Link>
                  </h3>
                </Reveal>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs leading-6 text-white/40">Game titles are trademarks of their respective owners. Line-ups change weekly.</p>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#0b0414] px-4 py-24 sm:px-8" aria-labelledby="t-detail-title">
        <div className="relative mx-auto grid max-w-[1500px] items-center gap-12 lg:grid-cols-2">
          <div>
            <MaskHeading id="t-detail-title" className="font-display text-5xl uppercase leading-[0.9] text-white sm:text-7xl">
              Everything in one place
            </MaskHeading>
            <p className="mt-6 max-w-lg text-base leading-7 text-white/70">
              Entry fee, prize pool, slots, teams, rules, room details and the leaderboard for every tournament, right in the app.
            </p>
            <StoreButtons className="mt-8" placement="tournaments_bottom" />
          </div>
          <Parallax speed={-0.15} className="mx-auto w-full max-w-[340px]">
            <Image
              src="/images/app/tournament-detail.webp"
              alt="Hash app tournament detail with entry fee, prize pool, slots and tabs for teams, rules and leaderboard"
              width={720}
              height={1460}
              className="h-auto w-full rotate-3 rounded-[28px] border-4 border-white/10 shadow-[0_40px_100px_rgba(0,0,0,0.7)]"
            />
          </Parallax>
        </div>
      </section>
      <FaqSection id="tournaments-faq" faqs={FAQS} />
    </AppShell>
  );
}
