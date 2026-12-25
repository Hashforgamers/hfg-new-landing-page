import AppShell from "@/components/AppShell";
import JsonLd from "@/components/JsonLd";
import Link from "@/components/SiteLink";
import DeviceFrame from "@/components/landing/DeviceFrame";
import FaqSection from "@/components/landing/FaqSection";
import MaskHeading from "@/components/landing/MaskHeading";
import NavBar from "@/components/landing/NavBar";
import PageHero from "@/components/landing/PageHero";
import ScrollProgress from "@/components/landing/ScrollProgress";
import { SITE_NAME, SITE_URL, breadcrumbLd, buildPageMetadata } from "@/lib/site";
import { HOST_PAGE, HOST_TERMS_URL, HOST_URL } from "@/lib/tournaments";

export const metadata = buildPageMetadata({
  title: "Host an Esports Tournament",
  description:
    "Host an esports tournament for your college, club or team: online entries, QR passes, brackets, points tables, results, disputes and sponsors in one place.",
  path: HOST_PAGE,
  image: "/images/og-host.jpg",
  keywords: ["host esports tournament", "how to organise an esports tournament", "college esports tournament", "BGMI tournament organiser", "tournament management software India", "tournament bracket maker"],
});

const SERVICE = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Hash Tournaments",
  serviceType: "Esports tournament hosting software",
  description: "Software for colleges, clubs and esports teams to take entries, scan passes, run brackets and points tables, and publish results.",
  url: `${SITE_URL}${HOST_PAGE}`,
  areaServed: { "@type": "Country", name: "India" },
  provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  audience: { "@type": "Audience", audienceType: "Colleges, gaming communities, esports teams and creators" },
};

const WIDE = { width: 1760, height: 1100 };
/** The whole way, in the order in which a host does it. */
const STEPS = [
  { title: "Apply", image: "verify", ...WIDE, alt: "Verification page with every check finished",
    body: "Sign in with your email. There is no password. Tell us who you are, upload your PAN and one ID, and pay the verification fee once.",
    points: ["A college also names a faculty member, who approves from the official college email.", "Hash staff check it. You get an email with the answer.", "Your documents are deleted after the check."] },
  { title: "Create the tournament", image: "create", ...WIDE, alt: "Form with game, format, team size, dates and prizes",
    body: "Choose the game, a knockout or groups with points, the team size, the date and the prizes. Save a draft, pay the platform fee for its size and publish.",
    points: ["You see the fee before you pay it.", "Entry is free for players. Only a verified college can charge."] },
  { title: "Share it", image: "poster", kind: "paper", width: 900, height: 1273, alt: "Sample poster with prizes, date and a QR code",
    body: "You get a public page, a WhatsApp link and a poster with your logo, your sponsors and a QR code.",
    points: ["Teams scan it and enter on their phone.", "Accept each team yourself, or let them in automatically."] },
  { title: "Open the gate", image: "gate", kind: "phone", width: 780, height: 1600, alt: "Gate page on a phone with the players who are in",
    body: "Every player gets a pass by link or email. On the day, scan it with any phone camera.",
    points: ["A pass works once, so nobody enters on a copy.", "Give a helper the gate role. They see only this page."] },
  { title: "Play", image: "bracket", ...WIDE, alt: "Knockout bracket with results of the first round",
    body: "Draw the bracket or the groups in one click. Send room IDs only to the teams that play, and enter the results as they come in.",
    points: ["Teams follow it live on the public page.", "A referee can enter results without seeing your money or settings."] },
  { title: "Finish", image: "results", ...WIDE, alt: "Results with prizes marked as paid and confirmed by the winner",
    body: "Publish the results. Winners tell you where to send the prize, you pay them and mark it as paid.",
    points: ["Teams open disputes on the page and you answer in writing.", "Your public page shows which prizes you paid, so players trust the next one."] },
];

const MONEY = [
  ["You pay Hash", "A verification fee once, and a fixed platform fee for each tournament by its size. Hash takes no share of anything else."],
  ["Players pay you", "Only if you are a verified college, and straight to the college account. An entry fee and prizes go together only for a game registered as an e-sport."],
  ["Sponsors pay you", "Send them an offer page, note what you promised and put their logo on the page and the poster."],
  ["You pay the winners", "In full, within 7 days after the results. Hash never holds prizes, entry fees or sponsor money."],
];

const FAQS = [
  { q: "Who can host a tournament on Hash?", a: "Colleges, gaming communities, esports teams, companies and creators. The person who applies must be 18 or older. Hash checks every host first, so nobody else can publish a tournament." },
  { q: "What do I need to apply?", a: "Your email, phone number, PAN and one ID such as a passport, driving licence or voter ID. A college also needs a letter from the college and the approval of a faculty member from the official college email." },
  { q: "What does it cost?", a: "A verification fee once, and a platform fee for each tournament that depends on its number of teams. You see both amounts before you pay." },
  { q: "Can I charge an entry fee?", a: "Only a verified college can, and players pay the college directly. A tournament with an entry fee cannot have prizes, unless the game is registered as an e-sport in India. Everyone else hosts free tournaments." },
  { q: "Which games and formats can I run?", a: "Any game. Use a knockout bracket for games such as Valorant, CS2, EA FC and Tekken, or groups with a points table for BGMI and Free Fire." },
  { q: "Can my team help me run it?", a: "Yes. Invite people as manager, referee, gate or finance. Each role sees only what it needs, on a phone, tablet or laptop." },
  { q: "Who is responsible for the tournament?", a: "You are. You set the rules, run the matches and pay the prizes. Hash provides the software and can hide a tournament that breaks the host terms." },
  { q: "I own a gaming cafe. Do I need this?", a: "No. Cafes on Hash create tournaments in their cafe dashboard, and players enter them on this website too." },
];

function Actions({ placement }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <a href={HOST_URL} data-track="host_apply_click" data-track-placement={placement} className="rounded-full bg-white px-7 py-3 font-display text-xl uppercase tracking-wide text-black transition hover:bg-[#ff3d8b] hover:text-white">Apply or sign in</a>
      <span className="text-sm text-white/70">New or already a host, you only need your email.</span>
    </div>
  );
}

export default function HostTournamentPage() {
  return (
    <AppShell>
      <JsonLd data={[breadcrumbLd("Host a Tournament", HOST_PAGE), SERVICE]} />
      <ScrollProgress />
      <NavBar />
      <PageHero
        heading="Host an esports tournament"
        lines={["Your cup.", "One desk."]}
        body="For colleges, clubs, esports teams and creators. Take entries, scan players in, run the matches and publish the results from one place, on your phone or laptop."
        image="/images/hero-poster.jpg"
        actions={<Actions placement="host_hero" />}
        aside={<DeviceFrame kind="paper" src="/images/host/screen-poster.webp" alt="Sample poster of a college tournament" width={900} height={1273} priority sizes="340px" className="rotate-2" />}
      />

      <section className="overflow-hidden bg-[#0b0414] px-4 py-24 sm:px-8" aria-labelledby="host-steps">
        <div className="mx-auto max-w-[1400px]">
          <MaskHeading id="host-steps" className="font-display text-5xl uppercase leading-none text-white sm:text-7xl">From idea to winner</MaskHeading>
          <ol className="mt-16 space-y-20 sm:space-y-28">
            {STEPS.map((step, i) => (
              <li key={step.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
                <div className={i % 2 ? "lg:order-2" : ""}>
                  <h3 className="font-display text-4xl uppercase leading-none text-white sm:text-6xl"><span className="mr-4 text-[#ff9a3d]">{i + 1}</span>{step.title}</h3>
                  <p className="mt-5 max-w-xl text-base leading-7 text-white/80 sm:text-lg">{step.body}</p>
                  <ul className="mt-5 max-w-xl space-y-3">{step.points.map((point) => <li key={point} className="flex gap-3 text-[15px] leading-6 text-white/65"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff3d8b]" aria-hidden="true" />{point}</li>)}</ul>
                </div>
                <DeviceFrame kind={step.kind || "laptop"} src={`/images/host/screen-${step.image}.webp`} alt={step.alt} width={step.width} height={step.height} sizes={step.kind ? "340px" : "(max-width: 1024px) 100vw, 680px"} />
              </li>
            ))}
          </ol>
          <p className="mt-14 text-sm text-white/50">The pictures show a sample tournament.</p>
        </div>
      </section>

      <section className="bg-black px-4 py-24 sm:px-8" aria-labelledby="host-money">
        <div className="mx-auto max-w-[1400px]">
          <MaskHeading id="host-money" className="font-display text-5xl uppercase leading-none text-white sm:text-7xl">Where the money goes</MaskHeading>
          <dl className="mt-12 grid gap-x-16 sm:grid-cols-2">
            {MONEY.map(([name, text]) => <div key={name} className="border-t border-white/15 py-7"><dt className="font-display text-3xl uppercase leading-none text-white">{name}</dt><dd className="mt-3 max-w-lg text-[15px] leading-7 text-white/70">{text}</dd></div>)}
          </dl>
          <Actions placement="host_money" />
          <p className="mt-6 text-sm text-white/60">Read the <a href={HOST_TERMS_URL} className="text-white underline underline-offset-4">host terms and college terms</a>. Here to play? <Link href="/tournaments" className="text-white underline underline-offset-4">See open tournaments</Link></p>
        </div>
      </section>
      <FaqSection id="host-faq" title="Host questions" faqs={FAQS} />
    </AppShell>
  );
}
