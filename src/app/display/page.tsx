"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { Snowfall } from "@/components/Snowfall";
import { StatusDot } from "@/components/StatusDot";
import { NiceBadge } from "@/components/tv/NiceBadge";
import { NiceListScene } from "@/components/tv/NiceListScene";
import { WelcomeScene } from "@/components/tv/WelcomeScene";
import { useCurrentVisit } from "@/hooks/useCurrentVisit";
import { msUntilNextDubai5am } from "@/lib/time";

const WELCOME_MS = 20_000; // the welcome sign stays this long per arrival
const FRESH_MS = 4_000; // a shownAt this recent is a new arrival (covers poll delay)

type Scene = "welcome" | "list";

export default function DisplayPage() {
  preload("/img/tv-village.webp", { as: "image", fetchPriority: "high" });
  preload("/img/tv-nice-list.webp", { as: "image", fetchPriority: "high" });

  const { data, live, clockSkew } = useCurrentVisit();
  const [scene, setScene] = useState<Scene>("list");
  const [arrival, setArrival] = useState(0);
  const skew = useRef(0);

  useEffect(() => {
    skew.current = clockSkew;
  }, [clockSkew]);

  // A new group (or "Show again") → welcome sign for 20 s, then the Nice List.
  // On first load, a group shown less than 20 s ago gets the rest of its 20 s.
  const current = data?.current ?? null;
  const arrivalKey = current ? `${current.id}|${current.shownAt}` : null;
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (current) {
      const age = Date.now() + skew.current - Date.parse(current.shownAt);
      const remaining = age < FRESH_MS ? WELCOME_MS : WELCOME_MS - age;
      if (remaining > 0) {
        timers.push(
          setTimeout(() => {
            setScene("welcome");
            setArrival((a) => a + 1);
          }, 0),
        );
        timers.push(setTimeout(() => setScene("list"), remaining));
      } else {
        timers.push(setTimeout(() => setScene("list"), 0));
      }
    } else {
      timers.push(setTimeout(() => setScene("list"), 0));
    }
    return () => timers.forEach(clearTimeout);
    // Only a new arrival restarts the timing; `current` is read from the same render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrivalKey]);

  // Reload once a day at 05:00 Dubai time to clear any memory leaks.
  useEffect(() => {
    const t = setTimeout(() => window.location.reload(), msUntilNextDubai5am());
    return () => clearTimeout(t);
  }, []);

  const welcome = scene === "welcome" && current !== null;
  const todayCount = data?.todayCount ?? 0;

  return (
    <main className="tv fixed inset-0 flex items-center justify-center bg-marshmallow">
      {/* A 16:9 stage, as large as fits; everything inside is sized in cqw. */}
      <div
        data-stage
        className="relative overflow-hidden bg-marshmallow"
        style={{ width: "min(100vw, 177.7778vh)", aspectRatio: "16 / 9", containerType: "size" }}
      >
        <div className={`scene ${welcome ? "scene-on" : "scene-off"}`} data-scene="welcome" aria-hidden={!welcome}>
          {current && <WelcomeScene names={current.names} arrival={arrival} />}
        </div>
        <div className={`scene ${welcome ? "scene-off" : "scene-on"}`} data-scene="list" aria-hidden={welcome}>
          <NiceListScene rows={data?.recent ?? []} todayCount={todayCount} arrival={arrival} />
        </div>

        {todayCount > 0 && <NiceBadge count={todayCount} top={welcome ? "6.9cqw" : "1.1cqw"} />}

        <Snowfall className="absolute inset-0 z-20" />

        {!live && <StatusDot live={false} className="absolute bottom-3 right-3 z-30 opacity-80" />}
      </div>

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
      className="absolute left-0 top-0 z-40 h-28 w-28 opacity-0"
    />
  );
}
