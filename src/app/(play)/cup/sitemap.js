import { listOrganizers, listTournaments } from "@/lib/server/tournaments";
import { SITE_URL } from "@/lib/site";
import { cupPath, organizerPath } from "@/lib/tournaments";

// /cup/sitemap.xml: tournaments that are live, coming up or recently finished, and the verified hosts.
export const revalidate = 300;

export default async function sitemap() {
  const [cups, hosts] = await Promise.all([listTournaments({ limit: 100 }), listOrganizers()]);
  return [...hosts.map((h) => ({ url: `${SITE_URL}${organizerPath(h.slug)}`, changeFrequency: "daily", priority: 0.6 })), ...cups.map((t) => ({
    url: `${SITE_URL}${cupPath(t.id)}`, changeFrequency: t.phase === "completed" ? "monthly" : "hourly", priority: t.phase === "completed" ? 0.4 : 0.8,
    ...(t.banner ? { images: [t.banner] } : {}),
  }))];
}
