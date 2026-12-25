import { cache } from "react";
import { BadgeCheck, MapPin } from "lucide-react";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import TournamentCard from "@/components/play/TournamentCard";
import { Breadcrumbs, Container, breadcrumbsLd } from "@/components/play/parts";
import { Empty } from "@/components/play/ui";
import { listTournaments, loadOrganizer } from "@/lib/server/tournaments";
import { SITE_URL, buildPageMetadata } from "@/lib/site";
import { gameName, isOrganizerSlug, organizerPath, when } from "@/lib/tournaments";

const KINDS = { community: "Gaming community", college: "College", esports_org: "Esports organization", company: "Company", creator: "Creator" };
const LINKS = [["instagram", "Instagram"], ["youtube", "YouTube"], ["discord", "Discord"], ["website", "Website"]];

/** The verified organizer, "missing" (none, or no longer verified) or null (backend unreachable). */
const getOrganizer = cache(async (slug) => {
  if (!isOrganizerSlug(slug)) return "missing";
  try {
    return await loadOrganizer(slug);
  } catch (error) {
    return error?.status === 404 ? "missing" : null;
  }
});

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const o = await getOrganizer(slug);
  if (!o || o === "missing") return buildPageMetadata({ title: "Tournament host", path: organizerPath(slug), noIndex: true });
  return buildPageMetadata({
    title: `${o.name}: Verified Esports Tournament Host`,
    description: `${o.name}${o.city ? ` from ${o.city}` : ""} hosts ${o.games.slice(0, 3).map(gameName).join(", ") || "esports"} tournaments on Hash. See open tournaments, results and paid prizes.`,
    path: organizerPath(o.slug),
    keywords: [`${o.name} tournament`, ...o.games.slice(0, 3).map((g) => `${gameName(g)} tournament`)],
  });
}

export default async function OrganizerPage({ params }) {
  const { slug } = await params;
  const o = await getOrganizer(slug);
  if (o === "missing") notFound();
  if (!o) return <Container className="py-24"><Empty title="This page could not load"><a href={organizerPath(slug)} className="underline">Try again</a></Empty></Container>;

  const cups = await listTournaments({ organizer: o.slug, limit: 100 });
  const next = cups.filter((t) => t.phase !== "completed"), finished = cups.filter((t) => t.phase === "completed");
  const crumbs = [{ name: "Home", href: "/" }, { name: "Tournaments", href: "/tournaments" }, { name: o.name, href: organizerPath(o.slug) }];
  const links = LINKS.filter(([key]) => o.links[key]);
  const { record } = o;
  const ld = {
    "@context": "https://schema.org", "@type": "Organization", name: o.name, url: `${SITE_URL}${organizerPath(o.slug)}`, description: o.about || undefined,
    logo: o.logo || undefined, sameAs: links.map(([key]) => o.links[key]),
  };
  return (
    <>
      <JsonLd data={[ld, breadcrumbsLd(crumbs, SITE_URL)]} />
      <Container className="pb-16 pt-6 sm:pt-8">
        <Breadcrumbs items={crumbs} />
        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
          {o.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={o.logo} alt="" className="h-24 w-24 shrink-0 rounded-[24px] border border-white/[0.1] bg-white/5 object-contain" />
          )}
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/60">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300"><BadgeCheck className="h-4 w-4" aria-hidden />Verified by Hash{o.verifiedAt ? ` since ${when(o.verifiedAt, { time: false, year: true }).replace(/^\w+,?\s/, "")}` : ""}</span>
              {KINDS[o.kind]}{o.city && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{o.city}</span>}
            </p>
            <h1 className="mt-2 break-words font-display text-[clamp(2.2rem,4.4vw,3.75rem)] uppercase leading-[0.95] text-white">{o.name}</h1>
          </div>
        </div>
        {o.about && <p className="mt-6 max-w-2xl whitespace-pre-line text-[15px] leading-7 text-white/75">{o.about}</p>}
        {o.games.length > 0 && <p className="mt-3 text-sm text-white/55">Hosts {o.games.map(gameName).join(", ")}</p>}
        {links.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{links.map(([key, label]) => <a key={key} href={o.links[key]} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-9 items-center rounded-full border border-white/15 px-4 text-sm font-semibold text-white transition hover:bg-white/10">{label}</a>)}</div>}

        <dl className="mt-8 grid grid-cols-2 overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#0e0e12] sm:grid-cols-4">
          {[["Tournaments finished", record.finished], ["Running or open now", record.running], ["Prizes paid", record.won ? `${record.paid} of ${record.won}` : "None yet"], ["Confirmed by winners", record.won ? `${record.confirmed} of ${record.won}` : "None yet"]].map(([name, value], i) => (
            <div key={name} className={`p-4 sm:p-5 ${i % 2 ? "border-l border-white/[0.08]" : ""} ${i > 1 ? "border-t border-white/[0.08] sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
              <dt className="text-[13px] text-white/50">{name}</dt><dd className="mt-1.5 text-xl font-semibold text-white">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[13px] text-white/50">The host pays the prizes, not Hash. A prize counts as confirmed when the winning team says it arrived.</p>

        <Section title="Open and coming up" cups={next} empty="No open tournament right now." />
        {finished.length > 0 && <Section title="Finished" cups={finished} />}
      </Container>
    </>
  );
}

function Section({ title, cups, empty }) {
  return (
    <section className="mt-12">
      <h2 className="mb-5 text-xl font-semibold tracking-tight text-white">{title}</h2>
      {cups.length ? <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{cups.map((t) => <li key={t.id}><TournamentCard t={t} cafe={false} /></li>)}</ul> : <p className="text-[15px] text-white/60">{empty}</p>}
    </section>
  );
}
