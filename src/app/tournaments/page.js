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
import { HOST_PAGE, HOST_URL, organizerPath } from "@/lib/tournaments";
import { BadgeCheck } from "lucide-react";

export const metadata = buildPageMetadata({
  title: "Esports Tournaments in India",
  description:
    "Join esports tournaments in India by verified hosts and gaming cafes: BGMI, Valorant, Free Fire, EA FC and more. Free and paid entry, squads, rooms and results.",
  path: "/tournaments",
  keywords: ["esports tournaments India", "esports tournament app", "online gaming tournaments in India", "gaming tournament app", "BGMI tournament app", "Free Fire tournament app", "Valorant tournament India", "free entry tournament", "free entry tournaments India", "esports tournament today", "online tournament today", "gaming tournament near me", "tournament app to earn rewards"],
});

// The tournament lists refresh themselves; the rest of the page is static.
export const revalidate = 120;

const PRIMARY = "rounded-full bg-white px-7 py-3 font-display text-xl uppercase tracking-wide text-black transition hover:bg-[#ff3d8b] hover:text-white";
const SECONDARY = "rounded-full border border-white/30 px-7 py-3 font-display text-xl uppercase tracking-wide text-white transition hover:border-white";

const STEPS = [
  { title: "Pick a tournament", body: "Every tournament shows its host, date, entry, prizes and free places." },
  { title: "Enter", body: "Log in and enter solo, or add your team and share the invite link. Free and paid entries are marked clearly." },
  { title: "Play your matches", body: "Your passes, bracket or group, and room details appear on the tournament page." },
  { title: "See the results", body: "Results go public after the matches. The host pays the prizes straight to the winners." },
];

const HOSTING = [
  { title: "Take entries", body: "One link and one QR poster. Teams enter on their phone and every player gets a pass." },
  { title: "Run the day", body: "Scan passes at the gate, draw brackets or groups and send rooms only to the teams that play." },
  { title: "Finish it properly", body: "Publish results, settle disputes in writing and show players which prizes you paid." },
];

const FAQS = [
  {
    q: "Which games have tournaments on Hash?",
    a: "Hosts run tournaments for BGMI, Valorant, Free Fire, EA FC, Call of Duty Mobile, Clash Royale, Tekken and other PC and console titles. The line-up changes every week, so check this page for what is open.",
  },
  {
    q: "Who runs the tournaments?",
    a: "Verified hosts and gaming cafes. A verified host is a college, club, esports team or creator that Hash checked before it could publish. The host sets the rules, runs the matches and pays the prizes. Hash provides the software.",
  },
  {
    q: "Are Hash tournaments free to enter?",
    a: "Most are free, and some have an entry fee. Every tournament shows this before you enter. You pay an entry fee to the host or the cafe, not to Hash.",
  },
  {
    q: "Can I play solo or do I need a team?",
    a: "Both. The tournament page shows the team size. For a team event, the captain enters the team and invites the others with a link.",
  },
  {
    q: "When do I get the room ID and match details?",
    a: "They appear on the tournament page before your match. Log in with the account you entered with. Only teams in that match see the room password.",
  },
  {
    q: "How do I see results and get my prize?",
    a: "The host publishes the results on the tournament page. Winners tell the host where to send the prize, and the host pays it to them directly. The page of a verified host shows which prizes were paid and confirmed.",
  },
  {
    q: "What if I disagree with a result?",
    a: "Open a dispute from your team's entry page. The host answers it in writing. If the host does not treat you fairly, you can send a complaint to Hash from the same place.",
  },
  {
    q: "Is there a gaming tournament near me?",
    a: "Each tournament says if it is online or at a venue. Gaming cafes on Hash also host tournaments, which are listed on this page. You can book a PC or console at a cafe near you to practise.",
  },
  {
    q: "Can I host a tournament on Hash?",
    a: "Yes, after Hash has verified you. Apply at host.hashforgamers.com with your email, send your PAN and one ID, and pay the verification fee once.",
  },
  {
    q: "Do I earn HashCoins for playing tournaments?",
    a: "Yes, in tournaments in the Hash app. Joining and finishing matches earns HashCoins, which you can spend on game passes, offers and gear. Streamers can earn them too.",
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
        body="Tournaments by verified hosts and gaming cafes, with real brackets, points tables and results. Enter solo or bring your squad."
        image="/images/hero-poster.jpg"
        actions={
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {cups.length > 0 && <a href={hosted.length > 0 ? "#verified-hosts" : "#cafe-tournaments"} className={PRIMARY}>See open tournaments</a>}
            <Link href={HOST_PAGE} data-track="host_page_click" data-track-placement="tournaments_hero" className={SECONDARY}>Host a tournament</Link>
          </div>
        }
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
      <InfoCards id="host-steps" title="Run your own" items={HOSTING} tone="pink" />
      <div className="bg-[#ff3d8b] px-4 pb-24 sm:px-8">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-6 gap-y-4">
          <a href={HOST_URL} data-track="host_apply_click" data-track-placement="tournaments_host" className="rounded-full bg-black px-7 py-3 font-display text-xl uppercase tracking-wide text-white transition hover:bg-white hover:text-black">Apply as a host</a>
          <Link href={HOST_PAGE} className="font-semibold text-black underline underline-offset-4">See how hosting works</Link>
        </div>
      </div>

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
              Take it with you
            </MaskHeading>
            <p className="mt-6 max-w-lg text-base leading-7 text-white/70">
              Browse tournaments by game, enter with your squad and earn HashCoins. Get the Hash app for free.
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
