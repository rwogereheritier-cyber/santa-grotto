"use client";

import { useEffect, useRef } from "react";
import { BrandImage } from "@/components/BrandImage";
import { FairyLights } from "@/components/FairyLights";
import { NameSign, type SignValue } from "@/components/NameSign";
import { Snowfall } from "@/components/Snowfall";
import { StatusDot } from "@/components/StatusDot";
import { useCurrentVisit } from "@/hooks/useCurrentVisit";
import { msUntilNextDubai5am } from "@/lib/time";

export default function DisplayPage() {
  const { current, live } = useCurrentVisit();

  const sign: SignValue | undefined =
    current === undefined
      ? undefined
      : current === null
        ? { key: "empty", name: null }
        : { key: `${current.id}|${current.shownAt}`, name: current.name };

  // Reload once a day at 05:00 Dubai time to clear any memory leaks.
  useEffect(() => {
    const t = setTimeout(() => window.location.reload(), msUntilNextDubai5am());
    return () => clearTimeout(t);
  }, []);

  return (
    <main
      className="tv fixed inset-0 bg-gradient-to-b from-snow from-55% to-marshmallow"
      style={{ ["--u" as string]: "min(1vw, 1.7778vh)" }}
    >
      <Snowfall className="absolute inset-0" />

      <FairyLights className="absolute inset-x-0 top-0" />

      {/* Santa top-right, below the lights; holly bottom-left. */}
      <div
        className="absolute"
        style={{ top: "calc(var(--u) * 9)", right: "calc(var(--u) * 4)", width: "calc(var(--u) * 17)", height: "calc(var(--u) * 17)" }}
      >
        <BrandImage kind="santa" className="h-full w-full" />
      </div>

      <div
        className="absolute"
        style={{ bottom: "calc(var(--u) * 3)", left: "calc(var(--u) * 3)", width: "calc(var(--u) * 15)", height: "calc(var(--u) * 15)" }}
      >
        <BrandImage kind="holly" className="h-full w-full" />
      </div>

      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ padding: "0 calc(var(--u) * 6)" }}>
        <p
          className="font-bold uppercase text-holly"
          style={{ fontSize: "calc(var(--u) * 2.4)", letterSpacing: "0.32em", marginRight: "-0.32em" }}
        >
          Welcome to Santa&apos;s Grotto
        </p>
        <NameSign value={sign} />
        <div
          className="rounded-full bg-fairy"
          style={{ width: "calc(var(--u) * 10)", height: "calc(var(--u) * 0.6)" }}
        />
      </div>

      {!live && <StatusDot live={false} className="absolute bottom-3 right-3 opacity-80" />}

      <FullscreenCorner />
    </main>
  );
}

/** Hidden: tap the top-left corner 5 times within 3 s to toggle fullscreen. */
function FullscreenCorner() {
  const taps = useRef<number[]>([]);

  const onTap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 3000), now];
    if (taps.current.length < 5) return;
    taps.current = [];
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
    } catch {
      // Fullscreen not allowed on this browser: ignore.
    }
  };

  return (
    <button
      type="button"
      aria-label="Toggle fullscreen"
      onPointerDown={onTap}
      className="absolute left-0 top-0 h-28 w-28 opacity-0"
    />
  );
}
