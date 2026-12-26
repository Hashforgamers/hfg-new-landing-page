/** Accounts a cafe can show, in display order. Same keys as hfg-dashboard's cafe_public_profile service. */
export const SOCIALS = [
  ["whatsapp", "WhatsApp"],
  ["instagram", "Instagram"],
  ["youtube", "YouTube"],
  ["facebook", "Facebook"],
  ["discord", "Discord"],
  ["x", "X"],
  ["google", "Google reviews"],
  ["website", "Website"],
];

/** Known accounts with a web link; anything else from the backend is dropped. */
export function socialLinks(raw) {
  const out = {};
  for (const [id] of SOCIALS) {
    const url = raw?.[id];
    if (typeof url === "string" && (id === "website" ? /^https?:\/\//i : /^https:\/\//i).test(url)) out[id] = url;
  }
  return out;
}
