import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { gameLook } from "@/lib/game-look";
import { loadTournament } from "@/lib/server/tournaments";
import { entryText, gameName, isTournamentId, prizeText, when } from "@/lib/tournaments";

/** The picture that WhatsApp, Google and social apps show for a tournament without a banner. */
const anton = readFile(path.join(process.cwd(), "src/assets/anton.ttf"));

const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

export async function GET(_request, { params }) {
  const { id } = await params;
  const t = isTournamentId(id) ? await loadTournament(id.toLowerCase()).catch(() => null) : null;
  if (!t) return new Response("Not found", { status: 404 });
  const [dark, accent] = gameLook(t.game);
  const title = clip(t.title, 60), first = t.prizes.find((p) => p.rank === 1);
  const facts = [when(t.startAt), t.fee > 0 ? `Entry ${entryText(t)}` : "Free entry", first && `1st prize ${clip(prizeText(first), 28)}`].filter(Boolean);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", color: "#fff", fontFamily: "Anton", backgroundColor: "#000", backgroundImage: `linear-gradient(125deg, ${dark} 0%, #000 72%)` }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 38 }}>
          <span style={{ color: accent, textTransform: "uppercase" }}>{gameName(t.game)} tournament</span>
          <span>HASH FOR GAMERS</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: title.length > 34 ? 84 : 116, lineHeight: 1.06, textTransform: "uppercase" }}>{title}</div>
          <div style={{ display: "flex", marginTop: 20, fontSize: 40, color: "rgba(255,255,255,0.75)" }}>{t.organized ? "By" : "At"} {clip(t.cafe, 44)}</div>
        </div>
        <div style={{ display: "flex", borderTop: `6px solid ${accent}`, paddingTop: 28, fontSize: 38 }}>
          {facts.map((fact) => <span key={fact} style={{ marginRight: 56 }}>{fact}</span>)}
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: "Anton", data: await anton, weight: 400 }], headers: { "Cache-Control": "public, max-age=600, s-maxage=3600" } },
  );
}
