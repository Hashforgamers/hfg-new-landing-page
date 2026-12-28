"use client";

import { useEffect, useId, useRef, useState } from "react";
import { secureCall } from "@/lib/secure/client";
import { Input, cx } from "./ui";

/**
 * PIN code box with a dropdown. It lists the PINs of the chosen city, narrows
 * as digits are typed, and reports the city and state of a known PIN through
 * onPlace. An unknown PIN is simply typed in full.
 */
export default function PinField({ value, city, state, onChange, onPlace }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [pins, setPins] = useState([]);
  const [active, setActive] = useState(-1);
  const typed = useRef(false);
  const place = useRef(onPlace);
  place.current = onPlace;

  useEffect(() => {
    if (!open) return undefined;
    let stale = false;
    // A full PIN already in the box still opens the whole city's list.
    const digits = typed.current ? value : "";
    const timer = setTimeout(async () => {
      let found = [];
      try {
        found = (await secureCall("store.pincodes", { digits, city, state })).pins;
      } catch {}
      if (stale) return;
      setPins(found);
      setActive(-1);
      if (typed.current && value.length === 6) {
        typed.current = false;
        setOpen(false);
        const exact = found.find((p) => p.pin === value);
        if (exact) place.current(exact);
      }
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [open, value, city, state]);

  const show = open && pins.length > 0;
  function pick(p) {
    typed.current = false;
    setOpen(false);
    place.current(p);
  }
  function onKeyDown(e) {
    if (e.key === "Escape") setOpen(false);
    if (e.key === "ArrowDown" && !open) setOpen(true);
    if (!show) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : i < 0 ? 0 : -1) + pins.length) % pins.length);
    }
    if (e.key === "Enter" && pins[active]) {
      e.preventDefault();
      pick(pins[active]);
    }
  }
  useEffect(() => {
    if (show && active >= 0) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [show, active, id]);

  return (
    <div className="font-body relative">
      <label htmlFor={id} className="mb-2 block text-[13px] font-medium text-white/70">PIN code</label>
      <Input
        id={id}
        required
        role="combobox"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? `${id}-${active}` : undefined}
        inputMode="numeric"
        maxLength={6}
        pattern="[1-9][0-9]{5}"
        title="A 6-digit PIN code"
        autoComplete="postal-code"
        value={value}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          typed.current = true;
          setOpen(true);
          onChange(e.target.value.replace(/\D/g, ""));
        }}
      />
      {show && (
        <ul id={`${id}-list`} role="listbox" aria-label="PIN codes" className="absolute inset-x-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-white/10 bg-[#141418] p-1.5 shadow-2xl">
          {pins.map((p, i) => (
            <li
              key={p.pin}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              // Keep the focus in the box so the click lands before the list closes.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(p)}
              className={cx("cursor-pointer rounded-xl px-3 py-2.5 text-sm", i === active ? "bg-white/10" : "hover:bg-white/[0.06]")}
            >
              <span className="font-semibold text-white">{p.pin}</span> <span className="text-white/75">{p.area}</span>
              <span className="block text-[12px] text-white/45">{p.city}, {p.state}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
