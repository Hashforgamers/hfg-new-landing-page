import { listTournaments } from "@/lib/server/tournaments";
import { SITE_URL } from "@/lib/site";
import { cupPath } from "@/lib/tournaments";

// /cup/sitemap.xml: cafe tournaments that are live, coming up or recently finished.
export const revalidate = 300;

export default async function sitemap() {
  return (await listTournaments({ limit: 100 })).map((t) => ({
    url: `${SITE_URL}${cupPath(t.id)}`, changeFrequency: t.phase === "completed" ? "monthly" : "hourly", priority: t.phase === "completed" ? 0.4 : 0.8,
    ...(t.banner ? { images: [t.banner] } : {}),
  }));
}
