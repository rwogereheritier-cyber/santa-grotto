"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface SignValue {
  /** Changes whenever the sign should animate (new name, or "show again"). */
  key: string;
  /** null = no name yet today. */
  name: string | null;
}

const EMPTY_TEXT = "Santa is getting ready…";

/** One screen unit: 1vw on a 16:9 screen, smaller if the screen is taller. */
function unitPx() {
  return Math.min(window.innerWidth / 100, (window.innerHeight * 16) / 9 / 100);
}

/**
 * The child's name, as large as fits on one line (max ~18vw), with a soft
 * 200 ms fade-out and 400 ms fade/slide-in when it changes.
 */
export function NameSign({ value }: { value: SignValue | undefined }) {
  const [shown, setShown] = useState<SignValue | undefined>(undefined);
  const [phase, setPhase] = useState<"in" | "out" | "enter">("enter");
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const shownKey = shown?.key;

  // ── Transition ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!value || value.key === shownKey) return;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const swapIn = () => {
      setShown(value);
      setPhase("enter");
    };

    if (shownKey === undefined) {
      timers.push(setTimeout(swapIn, 0));
    } else {
      timers.push(setTimeout(() => setPhase("out"), 0));
      timers.push(setTimeout(swapIn, 200));
    }
    return () => timers.forEach(clearTimeout);
    // Only react to a new key; `value` is read fresh from the closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.key, shownKey]);

  // After a swap, wait two frames (so "enter" is painted), then fade/slide in.
  useEffect(() => {
    if (phase !== "enter" || shownKey === undefined) return;
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setPhase("in"));
    });
    return () => cancelAnimationFrame(raf);
  }, [phase, shownKey]);

  // ── Auto-fit to one line ───────────────────────────────────────────────
  useLayoutEffect(() => {
    const box = boxRef.current;
    const text = textRef.current;
    if (!box || !text || !shown) return;

    const fit = () => {
      const max = (shown.name ? 18 : 6) * unitPx();
      text.style.fontSize = "100px";
      const natural = text.scrollWidth || 1;
      const size = Math.min(max, (box.clientWidth / natural) * 100 * 0.96);
      text.style.fontSize = `${Math.floor(size)}px`;
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    // Caveat Brush may arrive after first paint and change the width.
    document.fonts?.ready.then(fit).catch(() => {});
    document.fonts?.addEventListener?.("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", fit);
    };
  }, [shown]);

  const isEmpty = shown ? shown.name === null : false;

  return (
    <div
      ref={boxRef}
      className="flex w-full items-center justify-center overflow-hidden"
      style={{ height: "calc(var(--u) * 24)" }}
    >
      {shown && (
        <span
          ref={textRef}
          className={`name-${phase} inline-block whitespace-nowrap px-[0.15em] pb-[0.08em] font-display leading-none ${
            isEmpty ? "text-muted" : "text-grotto-red"
          }`}
        >
          {shown.name ?? EMPTY_TEXT}
        </span>
      )}
    </div>
  );
}
