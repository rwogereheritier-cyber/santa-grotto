"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { backoffMs, fetchJson, handleAuthFailure } from "@/lib/fetchJson";
import type { Visit } from "@/lib/store/types";

interface TodayResponse {
  ok: true;
  visits: Visit[];
  currentId: string | null;
  serverTime: string;
}

const POLL_MS = 3000;

/** Today's names for the iPad. Keeps the last good list when offline. */
export function useTodayVisits() {
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  // The server's clock at the last good poll: the recent window is measured
  // against it, so a wrong iPad clock can't hide or keep names.
  const [now, setNow] = useState<number | null>(null);
  const [live, setLive] = useState(true);
  const refreshRef = useRef<() => void>(() => {});

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;

    const schedule = (ms: number) => {
      clearTimeout(timer);
      if (!stopped) timer = setTimeout(tick, ms);
    };

    async function tick() {
      clearTimeout(timer);
      const res = await fetchJson<TodayResponse>("/api/visits/today");
      if (stopped) return;
      if (res.ok) {
        failures = 0;
        setLive(true);
        setVisits(res.data.visits);
        setCurrentId(res.data.currentId);
        setNow(Date.parse(res.data.serverTime) || Date.now());
        schedule(POLL_MS);
        return;
      }
      if (handleAuthFailure(res.status)) return;
      failures += 1;
      setLive(false);
      schedule(backoffMs(failures));
    }

    refreshRef.current = () => void tick();
    const onOnline = () => schedule(0);
    window.addEventListener("online", onOnline);
    tick();

    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  const refresh = useCallback(() => refreshRef.current(), []);

  return { visits, currentId, now, live, refresh };
}
