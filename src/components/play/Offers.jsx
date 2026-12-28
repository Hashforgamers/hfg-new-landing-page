"use client";

import { useState } from "react";
import { Check, Copy, Tag, X } from "lucide-react";
import { offerEnds, offerLabel } from "@/lib/offers";
import { Button, Input, Panel, cx, inr } from "./ui";

function CopyCode({ code }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? `${code} copied` : `Copy code ${code}`}
      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-dashed border-white/30 px-3.5 py-1.5 text-[13px] font-semibold text-white transition hover:border-white"
    >
      {code}
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden /> : <Copy className="h-3.5 w-3.5 text-white/50" aria-hidden />}
    </button>
  );
}

/** Live offers above the marketplace grid. */
export function OfferBanner({ offers }) {
  if (!offers.length) return null;
  return (
    <ul className="mb-5 grid gap-3" aria-label="Live offers">
      {offers.slice(0, 3).map((o) => (
        <li key={o.code} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#ff9a3d]/30 bg-[#ff9a3d]/[0.08] px-4 py-3 sm:px-5">
          <Tag className="h-[18px] w-[18px] shrink-0 text-[#ff9a3d]" aria-hidden />
          <p className="min-w-0 flex-1 text-[15px] text-white/75">
            <span className="font-semibold text-white">
              {offerLabel(o)} {o.everything ? "everything" : `${o.count} ${o.count === 1 ? "item" : "items"}`}.
            </span>{" "}
            {o.automatic ? "Already in the price." : "Use the code in your cart."} {offerEnds(o) && `${offerEnds(o)}.`}
          </p>
          {!o.automatic && <CopyCode code={o.code} />}
        </li>
      ))}
    </ul>
  );
}

/** Code offers under the price on a product page. */
export function ProductOffers({ offers }) {
  const codes = (offers || []).filter((o) => !o.automatic);
  if (!codes.length) return null;
  return (
    <ul className="mt-5 grid gap-3" aria-label="Offers on this product">
      {codes.map((o) => (
        <li key={o.code} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#ff9a3d]/30 bg-[#ff9a3d]/[0.08] px-4 py-3">
          <Tag className="h-[18px] w-[18px] shrink-0 text-[#ff9a3d]" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-white">{o.priceAfter > 0 ? `${inr(o.priceAfter)} with this code` : `${offerLabel(o)} with this code`}</p>
            <p className="mt-0.5 text-[13px] text-white/55">
              {[o.priceAfter > 0 && offerLabel(o), "Use it in your cart", offerEnds(o)].filter(Boolean).join(" · ")}
            </p>
          </div>
          <CopyCode code={o.code} />
        </li>
      ))}
    </ul>
  );
}

/** Code box plus the live offers that fit the cart. */
export function PromoPanel({ promotions, offers, busy, error, onApply, onRemove }) {
  const [code, setCode] = useState("");
  const working = busy.startsWith("promo");
  const applied = new Set(promotions.map((p) => p.code));
  const available = offers.filter((o) => !applied.has(o.code));

  async function submit(e) {
    e.preventDefault();
    if (code.trim() && (await onApply(code))) setCode("");
  }

  return (
    <Panel>
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-white/45">Offers</p>
      <form onSubmit={submit} className="mt-4 flex gap-2">
        <Input
          aria-label="Offer code"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "promo-error" : undefined}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Enter a code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={60}
          className="min-w-0"
        />
        <Button type="submit" variant="ghost" loading={busy === "promo:apply"} disabled={!code.trim() || Boolean(busy)}>
          Apply
        </Button>
      </form>
      {error && <p id="promo-error" role="alert" className="mt-2 text-[13px] text-red-300">{error}</p>}

      {(promotions.length > 0 || available.length > 0) && (
        <ul className="mt-4 grid gap-2">
          {promotions.map((p) => (
            <li key={p.code} className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.08] px-4 py-2">
              <Check className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
              <p className="min-w-0 flex-1 truncate text-sm text-emerald-100">
                <span className="font-semibold">{p.code}</span> applied
              </p>
              {!p.automatic && (
                <button type="button" aria-label={`Remove ${p.code}`} disabled={working} onClick={() => onRemove(p.code)} className="rounded-full p-2 text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-40">
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
          {available.map((o) => (
            <li key={o.code} className={cx("flex min-h-[56px] items-center gap-3 rounded-2xl border border-white/10 px-4 py-2")}>
              <Tag className="h-4 w-4 shrink-0 text-[#ff9a3d]" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{o.code}</p>
                <p className="text-[13px] text-white/55">{[offerLabel(o), offerEnds(o)].filter(Boolean).join(" · ")}</p>
              </div>
              <Button size="sm" variant="subtle" aria-label={`Apply ${o.code}`} loading={busy === `promo:${o.code}`} disabled={Boolean(busy)} onClick={() => onApply(o.code, o.code)}>
                Apply
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
