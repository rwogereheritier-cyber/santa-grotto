"use client";

import { useEffect, useState } from "react";
import { backoffMs, fetchJson, handleAuthFailure } from "@/lib/fetchJson";
import { dubaiDay } from "@/lib/time";

export interface CurrentVisit {
  id: string;
  name: string;
  shownAt: string;
}

interface CurrentResponse {
  ok: true;
  current: CurrentVisit | null;
  serverTime: string;
}

const CACHE_KEY = "grotto:current";
const POLL_MS = 2000;

function readCache(): CurrentVisit | null | undefined {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return undefined;
    const saved = JSON.parse(raw) as { day: string; current: CurrentVisit | null };
    // Yesterday's name is not today's name.
    return saved.day === dubaiDay() ? saved.current : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(current: CurrentVisit | null) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ day: dubaiDay(), current }));
  } catch {
    // Storage full or blocked: not worth breaking the TV over.
  }
}

/**
 * Polls the current name for the TV.
 * - `current`: undefined until we know anything, then a visit or null.
 * - `live`: false while the server can't be reached (show the amber dot).
 * On failure it keeps the last good name and backs off; it never throws.
 */
export function useCurrentVisit() {
  const [current, setCurrent] = useState<CurrentVisit | null | undefined>(undefined);
  const [live, setLive] = useState(true);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let lastKey: string | undefined;

    const apply = (next: CurrentVisit | null) => {
      const key = next ? `${next.id}|${next.shownAt}|${next.name}` : "none";
      if (key === lastKey) return;
      lastKey = key;
      setCurrent(next);
    };

    // Show the last good name straight away, before the network answers.
    const cached = readCache();
    if (cached !== undefined) timer = setTimeout(() => apply(cached), 0);

    const schedule = (ms: number) => {
      clearTimeout(timer);
      if (!stopped) timer = setTimeout(tick, ms);
    };

    async function tick() {
      const res = await fetchJson<CurrentResponse>("/api/visits/current");
      if (stopped) return;

      if (res.ok) {
        failures = 0;
        setLive(true);
        apply(res.data.current);
        writeCache(res.data.current);
        schedule(POLL_MS);
        return;
      }

      if (handleAuthFailure(res.status)) return;

      failures += 1;
      setLive(false);
      // First load with no network and no cache: show "Santa is getting ready…".
      if (lastKey === undefined) apply(null);
      schedule(backoffMs(failures));
    }

    const onOnline = () => schedule(0);
    window.addEventListener("online", onOnline);
    tick();

    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return { current, live };
}
