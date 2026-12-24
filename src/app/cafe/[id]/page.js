import { redirect } from "next/navigation";
import { loadCafes } from "@/lib/server/ops/booking";
import { BOOK, cafeIdFromSlug, cafePath, withQuery } from "@/lib/verticals";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

// /cafe/<id> opens the cafe in the Hash app when it is installed. Everyone
// else books the same cafe here.
export default async function CafeLinkPage({ params, searchParams }) {
  const { id } = await params;
  const vendorId = cafeIdFromSlug(id);
  let cafe = null;
  try {
    cafe = (await loadCafes()).find((c) => c.id === vendorId);
  } catch {}
  redirect(withQuery(cafe ? cafePath(cafe) : BOOK.root, await searchParams));
}
