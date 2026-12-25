import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import Tournament from "@/components/play/Tournament";
import { Breadcrumbs, Container, breadcrumbsLd } from "@/components/play/parts";
import { Empty } from "@/components/play/ui";
import { loadCafes } from "@/lib/server/ops/booking";
import { loadTournament } from "@/lib/server/tournaments";
import { SITE_URL, buildPageMetadata } from "@/lib/site";
import { cupPath, entryText, gameName, isTournamentId, organizerPath, prizeText, when } from "@/lib/tournaments";
import { cafeLocality, cafePath } from "@/lib/verticals";

/** The tournament, "missing" (gone or never public) or null (backend unreachable). */
async function getTournament(id) {
  if (!isTournamentId(id)) return "missing";
  try {
    return await loadTournament(id.toLowerCase());
  } catch (error) {
    return error?.status === 404 ? "missing" : null;
  }
}

const sharePicture = (id) => `${cupPath(id)}/share.png`;

export async function generateMetadata({ params }) {
  const { id } = await params;
  const t = await getTournament(id);
  if (!t || t === "missing") return buildPageMetadata({ title: "Tournament", path: cupPath(id), noIndex: true });
  const first = t.prizes.find((p) => p.rank === 1);
  return buildPageMetadata({
    title: `${t.title}: ${gameName(t.game)} Tournament ${t.organized ? "by" : "at"} ${t.cafe}`,
    description: `${t.online ? "Online " : ""}${gameName(t.game)} tournament ${t.organized ? "by" : "at"} ${t.cafe}, ${when(t.startAt, { year: true })}. ${t.fee > 0 ? `Entry ${entryText(t)}.` : "Free entry."}${first ? ` 1st prize ${prizeText(first)}.` : ""} Enter online, then follow the matches and results.`,
    path: cupPath(t.id),
    image: t.banner || sharePicture(t.id),
    keywords: [`${gameName(t.game)} tournament`, `${t.cafe} tournament`, t.organized ? "online esports tournament India" : "gaming cafe tournament"],
    noIndex: t.canceled,
  });
}

export default async function CupPage({ params }) {
  const { id } = await params;
  const t = await getTournament(id);
  if (t === "missing") notFound();
  if (!t) {
    return (
      <Container className="py-24">
        <Empty title="This tournament could not load"><a href={cupPath(id)} className="underline">Try again</a></Empty>
      </Container>
    );
  }
  const cafe = t.cafeId && (await loadCafes().catch(() => [])).find((c) => c.id === t.cafeId) || null;
  const crumbs = [{ name: "Home", href: "/" }, { name: "Tournaments", href: "/tournaments" }, { name: t.title, href: cupPath(t.id) }];
  const url = `${SITE_URL}${cupPath(t.id)}`;
  const event = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: t.title,
    url,
    sport: gameName(t.game),
    description: t.description || `${gameName(t.game)} tournament ${t.organized ? "by" : "at"} ${t.cafe}.`,
    startDate: t.startAt,
    endDate: t.endAt,
    image: [t.banner || `${SITE_URL}${sharePicture(t.id)}`],
    eventAttendanceMode: `https://schema.org/${t.online ? "Online" : "Offline"}EventAttendanceMode`,
    eventStatus: `https://schema.org/${t.canceled ? "EventCancelled" : "EventScheduled"}`,
    location: t.organized ? (t.online ? { "@type": "VirtualLocation", url } : { "@type": "Place", name: t.venue, address: { "@type": "PostalAddress", streetAddress: t.venue, addressCountry: "IN" } }) : {
      "@type": "Place",
      name: t.cafe,
      address: {
        "@type": "PostalAddress", streetAddress: cafe?.addressLine || undefined, addressLocality: (cafe && cafeLocality(cafe)) || undefined,
        addressRegion: cafe?.state || undefined, postalCode: cafe?.pincode || undefined, addressCountry: "IN",
      },
    },
    organizer: { "@type": "Organization", name: t.cafe, url: cafe ? `${SITE_URL}${cafePath(cafe)}` : t.host?.verified ? `${SITE_URL}${organizerPath(t.host.slug)}` : SITE_URL },
    ...(t.teams.length ? { competitor: t.teams.slice(0, 50).map((x) => ({ "@type": t.solo ? "Person" : "SportsTeam", name: x.name })) } : {}),
    isAccessibleForFree: !t.fee,
    offers: {
      "@type": "Offer", url, price: t.fee, priceCurrency: "INR", availability: `https://schema.org/${t.open ? "InStock" : "SoldOut"}`,
    },
  };
  return (
    <>
      <JsonLd data={[event, breadcrumbsLd(crumbs, SITE_URL)]} />
      <Container className="pb-16 pt-6 sm:pt-8">
        <Breadcrumbs items={crumbs} />
        <Tournament initial={t} cafe={cafe && { href: cafePath(cafe), address: [cafe.addressLine, cafe.pincode].filter(Boolean).join(", "), lat: cafe.lat, lng: cafe.lng }} />
      </Container>
    </>
  );
}
