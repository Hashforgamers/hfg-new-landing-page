import { loadProducts } from "@/lib/server/ops/store";
import { SITE_URL } from "@/lib/site";
import { productPath } from "@/lib/verticals";

// /marketplace/sitemap.xml: every listed product, rebuilt every few minutes.
export const revalidate = 300;

export default async function sitemap() {
  let products = [];
  try {
    products = await loadProducts();
  } catch {}
  // lastmod is the product's real update time. Stamping every URL with "now"
  // on each request teaches Google to ignore the field, so new listings are
  // not picked out for a fresh crawl.
  const stamp = (p) => {
    const d = p.updatedAt ? new Date(p.updatedAt) : null;
    return d && !Number.isNaN(d.getTime()) ? d : undefined;
  };
  const times = products.map(stamp).filter(Boolean);
  const newest = times.length ? new Date(Math.max(...times.map((d) => d.getTime()))) : undefined;
  return [
    { url: `${SITE_URL}/marketplace`, ...(newest ? { lastModified: newest } : {}), changeFrequency: "daily", priority: 0.8 },
    ...products.map((p) => ({
      url: `${SITE_URL}${productPath(p)}`,
      ...(stamp(p) ? { lastModified: stamp(p) } : {}),
      changeFrequency: "weekly",
      priority: 0.7,
      ...(p.thumbnail ? { images: [p.thumbnail] } : {}),
    })),
  ];
}
