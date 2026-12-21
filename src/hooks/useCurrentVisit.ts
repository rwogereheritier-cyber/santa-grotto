"use client";

import { useEffect, useState } from "react";
import { backoffMs, fetchJson, handleAuthFailure } from "@/lib/fetchJson";
import { dubaiDay } from "@/lib/time";

export interface CurrentVisit {
  id: string;
  names: string[];
  shownAt: string;
}

export interface NiceListRow {
  name: string;
  latest: boolean; // part of the group on screen now (shown in red)
}

export interface TvData {
  current: CurrentVisit | null;
  todayCount: number; // people today
  recent: NiceListRow[]; // up to 6 people shown in the last RECENT_WINDOW_MIN minutes
}

interface CurrentResponse extends TvData {
  ok: true;
  serverTime: string;
}

const CACHE_KEY = "grotto:tv:v2";
const POLL_MS = 2000;
const EMPTY: TvData = { current: null, todayCount: 0, recent: [] };

function readCache(): TvData | undefined {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return undefined;
    const saved = JSON.parse(raw) as { day: string; data: TvData };
    // Yesterday's names are not today's names.
    return saved.day === dubaiDay() && Array.isArray(saved.data?.recent) ? saved.data : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(data: TvData) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ day: dubaiDay(), data }));
  } catch {
    // Storage full or blocked: not worth breaking the TV over.
  }
}

/**
 * Polls what the TV shows, every 2 s.
 * - `data`: undefined until we know anything, then the last good answer.
 * - `live`: false while the server can't be reached (show the amber dot).
 * - `clockSkew`: server time minus this device's time, in ms.
 * On failure it keeps the last good data and backs off; it never throws.
 */
export function useCurrentVisit() {
  const [data, setData] = useState<TvData | undefined>(undefined);
  const [live, setLive] = useState(true);
  const [clockSkew, setClockSkew] = useState(0);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let lastJson: string | undefined;

    const apply = (next: TvData) => {
      const json = JSON.stringify(next);
      if (json === lastJson) return; // nothing changed: no re-render
      lastJson = json;
      setData(next);
    };

    // Show the last good data straight away, before the network answers.
    const cached = readCache();
    if (cached) timer = setTimeout(() => apply(cached), 0);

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
        const { current, todayCount, recent, serverTime } = res.data;
        const next: TvData = {
          current: current ?? null,
          todayCount: Number(todayCount) || 0,
          recent: Array.isArray(recent) ? recent : [],
        };
        const skew = Date.parse(serverTime) - Date.now();
        if (Number.isFinite(skew)) setClockSkew(skew);
        apply(next);
        writeCache(next);
        schedule(POLL_MS);
        return;
      }

      if (handleAuthFailure(res.status)) return;

      failures += 1;
      setLive(false);
      // First load with no network and no cache: show "Santa is getting ready…".
      if (lastJson === undefined) apply(EMPTY);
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

  return { data, live, clockSkew };
}
