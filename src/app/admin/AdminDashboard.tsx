"use client";

import { Monitor, Tablet } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { StatusDot } from "@/components/StatusDot";
import { fetchJson } from "@/lib/fetchJson";
import { joinNames } from "@/lib/names";
import type { DailyTotal, Device, DeviceRole, Visit } from "@/lib/store/types";

type PublicDevice = Omit<Device, "tokenHash">;

const POLL_MS = 3000;

function timeAgo(iso: string | null): string {
  if (!iso) return "never";
  const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (s < 90) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

export function AdminDashboard() {
  const [devices, setDevices] = useState<PublicDevice[] | null>(null);
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [live, setLive] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<DailyTotal[] | null>(null);

  // Past days only change overnight: load them once.
  useEffect(() => {
    fetchJson<{ days: DailyTotal[] }>("/api/admin/history").then((res) => {
      if (res.ok) setHistory(res.data.days);
    });
  }, []);

  const load = useCallback(async () => {
    const [d, t] = await Promise.all([
      fetchJson<{ devices: PublicDevice[] }>("/api/admin/devices"),
      fetchJson<{ visits: Visit[]; currentId: string | null }>("/api/admin/today"),
    ]);
    if (d.status === 401 || t.status === 401) {
      window.location.reload(); // session expired: back to the PIN form
      return;
    }
    setLive(d.ok && t.ok);
    if (d.ok) setDevices(d.data.devices);
    if (t.ok) {
      setVisits(t.data.visits);
      setCurrentId(t.data.currentId);
    }
  }, []);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      await load();
      if (!stopped) timer = setTimeout(loop, POLL_MS);
    };
    loop();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [load]);

  async function act(url: string, method: "POST" | "DELETE", body?: unknown) {
    setMessage(null);
    const res = await fetchJson(url, { method, body });
    if (!res.ok) setMessage(res.status === 0 ? "Can't reach the server." : res.error);
    await load();
  }

  const pending = devices?.filter((d) => d.status === "pending") ?? [];
  const approved = devices?.filter((d) => d.status === "approved") ?? [];

  return (
    <main className="min-h-dvh bg-marshmallow">
      <div className="mx-auto flex max-w-[720px] flex-col gap-6 px-5 py-8">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted">Santa&apos;s Grotto</p>
            <h1 className="text-2xl font-bold text-ink">Admin</h1>
          </div>
          <StatusDot live={live} withLabel />
        </header>

        {message && (
          <p className="rounded-[24px] bg-red-soft px-5 py-3 text-sm font-medium text-grotto-red">{message}</p>
        )}

        <Section title="Pending devices" count={pending.length}>
          {devices === null ? (
            <Empty>Loading…</Empty>
          ) : pending.length === 0 ? (
            <Empty>No devices waiting. Open the site on a new screen to get a code.</Empty>
          ) : (
            pending.map((d) => (
              <PendingRow
                key={d.id}
                device={d}
                onApprove={(role, label) => act(`/api/admin/devices/${d.id}/approve`, "POST", { role, label })}
                onReject={() => act(`/api/admin/devices/${d.id}`, "DELETE")}
              />
            ))
          )}
        </Section>

        <Section title="Approved devices" count={approved.length}>
          {approved.length === 0 ? (
            <Empty>None yet.</Empty>
          ) : (
            approved.map((d) => (
              <div key={d.id} className="flex items-center gap-3 px-5 py-3">
                {d.role === "entry" ? (
                  <Tablet size={20} strokeWidth={2} className="text-holly" />
                ) : (
                  <Monitor size={20} strokeWidth={2} className="text-holly" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{d.label}</p>
                  <p className="text-sm text-muted">
                    {d.role === "entry" ? "iPad" : "TV"} · {d.code} · seen {timeAgo(d.lastSeenAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Remove ${d.label}? It will go back to the pairing screen.`)) {
                      act(`/api/admin/devices/${d.id}`, "DELETE");
                    }
                  }}
                  className="h-11 rounded-full border-2 border-line px-4 text-sm font-medium text-grotto-red"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </Section>

        <Section
          title="Today"
          count={visits?.length ?? 0}
          action={
            visits && visits.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Clear all of today's names? The TV will show “Santa is getting ready…”.")) {
                    act("/api/admin/clear-today", "POST");
                  }
                }}
                className="h-9 rounded-full border-2 border-line px-4 text-sm font-medium text-grotto-red"
              >
                Clear today
              </button>
            ) : null
          }
        >
          {visits === null ? (
            <Empty>Loading…</Empty>
          ) : visits.length === 0 ? (
            <Empty>No names yet today.</Empty>
          ) : (
            visits.map((v) => (
              <div key={v.id} className="flex items-center gap-3 px-5 py-3">
                <span className="min-w-0 flex-1 font-medium text-ink">{joinNames(v.names ?? [v.name])}</span>
                {v.id === currentId && (
                  <span className="rounded-full bg-red-soft px-2.5 py-1 text-xs font-medium text-grotto-red">
                    On screen
                  </span>
                )}
                <span className="text-sm tabular-nums text-muted">
                  {new Date(v.createdAt).toLocaleTimeString("en-GB", {
                    timeZone: "Asia/Dubai",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))
          )}
        </Section>

        <Section title="Last 7 days" count={0}>
          {history === null ? (
            <Empty>Loading…</Empty>
          ) : (
            history.map((d) => (
              <div key={d.day} className="flex items-center justify-between px-5 py-3">
                <span className="text-ink">{formatDay(d.day)}</span>
                <span className="tabular-nums text-muted">
                  {d.people} {d.people === 1 ? "name" : "names"}
                </span>
              </div>
            ))
          )}
        </Section>
      </div>
    </main>
  );
}

/** '2026-12-20' → 'Sun 20 Dec'. The date is already a Dubai day. */
function formatDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function PendingRow({
  device,
  onApprove,
  onReject,
}: {
  device: PublicDevice;
  onApprove: (role: DeviceRole, label: string) => Promise<void>;
  onReject: () => Promise<void>;
}) {
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-3 px-5 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-3xl font-bold tracking-[0.12em] text-ink tabular-nums">{device.code}</span>
        <span className="text-sm text-muted">asked {timeAgo(device.createdAt)}</span>
      </div>
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        maxLength={30}
        placeholder="Label, e.g. iPad 1 or Grotto TV"
        className="h-11 rounded-full border-2 border-line px-4 outline-none focus:border-grotto-red"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => onApprove("entry", label))}
          className="h-11 rounded-full bg-grotto-red px-4 text-sm font-medium text-white disabled:opacity-40"
        >
          Approve as iPad
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => onApprove("display", label))}
          className="h-11 rounded-full bg-grotto-red px-4 text-sm font-medium text-white disabled:opacity-40"
        >
          Approve as TV
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(onReject)}
          className="h-11 rounded-full border-2 border-line px-4 text-sm font-medium text-ink disabled:opacity-40"
        >
          Reject
        </button>
      </div>
    </div>
  );
}

function Section({
  title,
  count,
  action,
  children,
}: {
  title: string;
  count: number;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-holly">
          {title} <span className="font-medium text-muted">{count > 0 ? count : ""}</span>
        </h2>
        {action}
      </div>
      <div className="divide-y-2 divide-line rounded-[24px] border-2 border-line bg-snow">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-5 text-muted">{children}</p>;
}
