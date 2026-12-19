"use client";

import { useEffect, useState } from "react";
import { StatusDot } from "@/components/StatusDot";
import { backoffMs, fetchJson } from "@/lib/fetchJson";

interface StatusResponse {
  ok: true;
  status: "unpaired" | "pending" | "approved";
  role: "entry" | "display" | null;
  code: string | null;
}

const POLL_MS = 3000;

// One registration at a time, even if the effect runs twice (React dev mode)
// or a retry overlaps a slow request. Two parallel registrations would leave
// the browser holding one device's cookie while showing the other's code.
let registering: Promise<unknown> | null = null;
function registerOnce(as: string | null) {
  registering ??= fetchJson<StatusResponse>("/api/devices/register", {
    method: "POST",
    body: { as },
  }).finally(() => {
    registering = null;
  });
  return registering;
}

export default function PairPage() {
  const [code, setCode] = useState<string | null>(null);
  const [live, setLive] = useState(true);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    // ?as=entry|display: only used when DEV_AUTO_APPROVE is on (local testing).
    const as = new URLSearchParams(window.location.search).get("as");

    const goTo = (role: StatusResponse["role"]) => {
      window.location.replace(role === "entry" ? "/entry" : "/display");
    };

    const schedule = (ms: number) => {
      if (!stopped) timer = setTimeout(tick, ms);
    };

    async function tick() {
      let res = await fetchJson<StatusResponse>("/api/devices/status");
      // New device, or removed by the admin: ask for a fresh code, then read
      // the status again so the code shown always matches this browser's cookie.
      if (res.ok && res.data.status === "unpaired") {
        await registerOnce(as);
        res = await fetchJson<StatusResponse>("/api/devices/status");
      }
      if (stopped) return;

      if (!res.ok) {
        failures += 1;
        setLive(false);
        schedule(backoffMs(failures));
        return;
      }
      failures = 0;
      setLive(true);
      if (res.data.status === "approved" && res.data.role) {
        goTo(res.data.role);
        return;
      }
      setCode(res.data.code);
      schedule(POLL_MS);
    }

    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-snow px-6 text-center">
      <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted">Ski Dubai</p>
      <h1 className="mt-4 font-display text-5xl text-grotto-red">Pair this screen</h1>
      <p className="mt-6 text-lg text-ink">Ask the admin to approve this code</p>

      <div className="mt-6 min-h-[120px] rounded-[24px] border-2 border-line px-10 py-6">
        <p className="font-ui text-7xl font-bold tracking-[0.12em] text-ink tabular-nums">
          {code ?? "· · ·"}
        </p>
      </div>

      <div className="mt-8 flex items-center gap-2 text-sm text-muted">
        <StatusDot live={live} />
        <span>{live ? "This page moves on by itself once approved." : "Can't reach the server. Retrying…"}</span>
      </div>
    </main>
  );
}
