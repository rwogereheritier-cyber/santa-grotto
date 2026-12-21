"use client";

import { ChevronDown, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { SafeImage } from "@/components/SafeImage";
import { StatusDot } from "@/components/StatusDot";
import { Toast, type ToastMessage } from "@/components/Toast";
import { useTodayVisits } from "@/hooks/useTodayVisits";
import { IPAD_RECENT_MAX, isRecent, RECENT_WINDOW_MIN } from "@/lib/config";
import { fetchJson, handleAuthFailure } from "@/lib/fetchJson";
import { cleanNames, GROUP_MAX, joinNames, NAME_MAX } from "@/lib/names";
import type { Visit } from "@/lib/store/types";

// Staff screen. Wording rule: no "Nice List" anywhere on this page.

const SEND_ERROR = "Couldn't send. Check Wi-Fi and try again.";
const SENT = "Sent to Santa's screen";

interface Row {
  id: number;
  value: string;
}

export default function EntryPage() {
  const { visits, currentId, now, live, refresh } = useTodayVisits();
  const [earlierOpen, setEarlierOpen] = useState(false);
  const nextId = useRef(1);
  const newRow = (): Row => ({ id: nextId.current++, value: "" });
  const [rows, setRows] = useState<Row[]>([{ id: 0, value: "" }]);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastId = useRef(0);
  const inputs = useRef(new Map<number, HTMLInputElement>());
  const focusNext = useRef<number | null>(null);

  // Focus a row after it has rendered (new row, row removed, form reset).
  useEffect(() => {
    if (focusNext.current === null) return;
    inputs.current.get(focusNext.current)?.focus();
    focusNext.current = null;
  }, [rows]);

  // Hide the toast after 2 s.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (kind: ToastMessage["kind"], text: string) =>
    setToast({ id: ++toastId.current, kind, text });

  const setValue = (id: number, value: string) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, value } : r)));

  function addRow() {
    if (rows.length >= GROUP_MAX) return;
    const row = newRow();
    focusNext.current = row.id;
    setRows((rs) => [...rs, row]);
  }

  function removeRow(id: number) {
    const index = rows.findIndex((r) => r.id === id);
    focusNext.current = rows[Math.max(0, index - 1)]?.id ?? null;
    setRows((rs) => rs.filter((r) => r.id !== id));
  }

  // Enter moves to the next row; in the last row it submits (default form behaviour).
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>, index: number) {
    if (e.key !== "Enter" || index === rows.length - 1) return;
    e.preventDefault();
    inputs.current.get(rows[index + 1].id)?.focus();
  }

  const typed = rows.some((r) => r.value.trim());

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    const result = cleanNames(rows.map((r) => r.value));
    if (!result.ok) {
      inputs.current.get(rows[0].id)?.focus();
      return;
    }
    setSending(true);
    const res = await fetchJson("/api/visits", { method: "POST", body: { names: result.names } });
    setSending(false);
    if (res.ok) {
      showToast("success", SENT);
      const row = newRow();
      focusNext.current = row.id;
      setRows([row]);
      refresh();
    } else if (!handleAuthFailure(res.status)) {
      // Keep every typed name so staff can just tap again.
      showToast("error", res.status === 400 ? res.error : SEND_ERROR);
    }
  }

  async function showAgain(v: Visit) {
    const res = await fetchJson(`/api/visits/${v.id}/show`, { method: "POST" });
    if (res.ok) {
      showToast("success", SENT);
      refresh();
    } else if (!handleAuthFailure(res.status)) {
      showToast("error", SEND_ERROR);
    }
  }

  async function remove(v: Visit) {
    const res = await fetchJson(`/api/visits/${v.id}`, { method: "DELETE" });
    if (res.ok || res.status === 404) refresh();
    else if (!handleAuthFailure(res.status)) showToast("error", SEND_ERROR);
  }

  const countPeople = (vs: Visit[]) => vs.reduce((sum, v) => sum + v.names.length, 0);
  const people = countPeople(visits ?? []);

  // Groups shown in the last RECENT_WINDOW_MIN minutes (newest first, max 8)
  // stay in the list; everything else folds into "Earlier today".
  const byShown = [...(visits ?? [])].sort((a, b) => b.shownAt.localeCompare(a.shownAt));
  const recentVisits = byShown
    .filter((v) => now !== null && isRecent(v.shownAt, now))
    .slice(0, IPAD_RECENT_MAX);
  const recentIds = new Set(recentVisits.map((v) => v.id));
  const earlierVisits = byShown.filter((v) => !recentIds.has(v.id));
  const earlierPeople = countPeople(earlierVisits);

  const rowFor = (v: Visit, recent: boolean) => (
    <VisitRow
      key={v.id}
      visit={v}
      // An older group is no longer on the TV in any useful sense: offer Show again.
      onScreen={recent && v.id === currentId}
      onShowAgain={() => showAgain(v)}
      onRemove={() => remove(v)}
    />
  );

  return (
    <main className="min-h-dvh bg-snow">
      <div className="mx-auto flex max-w-[560px] flex-col px-5 pb-16 pt-6">
        {/* Header: elf on the left, title in the white area on the right. */}
        <header className="relative aspect-[3/2] overflow-hidden rounded-[24px] bg-marshmallow">
          <SafeImage src="/img/ipad-hero.webp" className="absolute inset-0 h-full w-full object-cover" priority />
          <StatusDot live={live} withLabel className="absolute right-4 top-4" />
          <div className="absolute inset-y-0 right-0 flex w-[46%] flex-col justify-center pr-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-holly">Santa&apos;s Grotto</p>
            <h1 className="mt-2 font-display text-[34px] font-semibold leading-[1.1] text-grotto-red">
              Who&apos;s visiting Santa?
            </h1>
          </div>
        </header>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
          <ol className="flex flex-col gap-3">
            {rows.map((row, i) => (
              <li key={row.id} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-holly-soft font-display text-lg font-semibold text-holly"
                >
                  {i + 1}
                </span>
                <label htmlFor={`name-${row.id}`} className="sr-only">
                  Name {i + 1}
                </label>
                <input
                  id={`name-${row.id}`}
                  ref={(el) => {
                    if (el) inputs.current.set(row.id, el);
                    else inputs.current.delete(row.id);
                  }}
                  value={row.value}
                  onChange={(e) => setValue(row.id, e.target.value)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  placeholder={i === 0 ? "Name" : "Another name"}
                  autoFocus={i === 0}
                  maxLength={NAME_MAX}
                  autoCapitalize="words"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint={i === rows.length - 1 ? "send" : "next"}
                  className="h-14 min-w-0 flex-1 rounded-full border-2 border-line bg-snow px-5 font-display text-[21px] font-medium text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-grotto-red"
                />
                {i > 0 ? (
                  <button
                    type="button"
                    aria-label={`Remove name ${i + 1}`}
                    onClick={() => removeRow(row.id)}
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-muted active:bg-line"
                  >
                    <X size={22} strokeWidth={2} />
                  </button>
                ) : (
                  <span className="w-14 shrink-0" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={addRow}
            disabled={rows.length >= GROUP_MAX}
            className="flex h-14 items-center gap-2 self-start rounded-full pl-2 pr-4 font-medium text-holly disabled:opacity-40"
          >
            <Plus size={20} strokeWidth={2} />
            {rows.length >= GROUP_MAX ? `Up to ${GROUP_MAX} names` : "Add another name"}
          </button>

          <button
            type="submit"
            disabled={sending || !typed}
            className="h-16 w-full rounded-full bg-grotto-red font-display text-xl font-semibold text-white transition-opacity active:opacity-85 disabled:opacity-40"
          >
            {sending ? "Sending…" : "Send to Santa's screen"}
          </button>
        </form>

        <section className="mt-12">
          <div className="mb-3 flex items-baseline justify-between px-1">
            <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-holly">Today</h2>
            {people > 0 && (
              <span className="text-sm text-muted">
                {people} {people === 1 ? "name" : "names"}
              </span>
            )}
          </div>

          {visits === null ? (
            <p className="px-1 text-muted">{live ? "Loading today's names…" : "Can't load the list yet."}</p>
          ) : visits.length === 0 ? (
            <p className="rounded-[24px] border-2 border-line px-5 py-6 text-center text-muted">No names yet today.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {recentVisits.length > 0 ? (
                <ul className="divide-y-2 divide-line overflow-hidden rounded-[24px] border-2 border-line">
                  {recentVisits.map((v) => rowFor(v, true))}
                </ul>
              ) : (
                <p className="rounded-[24px] border-2 border-line px-5 py-6 text-center text-muted">
                  No names in the last {RECENT_WINDOW_MIN} minutes.
                </p>
              )}

              {earlierVisits.length > 0 && (
                <div className="overflow-hidden rounded-[24px] border-2 border-line">
                  <button
                    type="button"
                    aria-expanded={earlierOpen}
                    aria-controls="earlier-today"
                    onClick={() => setEarlierOpen((o) => !o)}
                    className="flex h-14 w-full items-center justify-between px-5 font-medium text-ink"
                  >
                    <span>
                      Earlier today: {earlierPeople} {earlierPeople === 1 ? "name" : "names"}
                    </span>
                    <ChevronDown
                      size={20}
                      strokeWidth={2}
                      className={`text-muted transition-transform ${earlierOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {earlierOpen && (
                    <ul id="earlier-today" className="divide-y-2 divide-line border-t-2 border-line">
                      {earlierVisits.map((v) => rowFor(v, false))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <Toast toast={toast} />
    </main>
  );
}

function VisitRow({
  visit,
  onScreen,
  onShowAgain,
  onRemove,
}: {
  visit: Visit;
  onScreen: boolean;
  onShowAgain: () => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const label = joinNames(visit.names);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    await action();
    setBusy(false);
    setConfirming(false);
  };

  if (confirming) {
    return (
      <li className="flex items-center gap-2 bg-red-soft py-2 pl-5 pr-2">
        <span className="min-w-0 flex-1 truncate font-medium text-ink">Remove {label}?</span>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="h-14 rounded-full px-5 font-medium text-ink"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(onRemove)}
          className="h-14 rounded-full bg-grotto-red px-5 font-medium text-white disabled:opacity-40"
        >
          Remove
        </button>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-2 py-2 pl-5 pr-2">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 py-2">
        <span className="font-display text-lg font-medium leading-snug text-ink">{label}</span>
        {onScreen && (
          <span className="shrink-0 rounded-full bg-red-soft px-2.5 py-1 text-xs font-medium text-grotto-red">
            On screen
          </span>
        )}
      </div>
      {!onScreen && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(onShowAgain)}
          className="flex h-14 shrink-0 items-center gap-2 rounded-full border-2 border-line px-4 font-medium text-ink disabled:opacity-40"
        >
          <RotateCcw size={18} strokeWidth={2} />
          Show again
        </button>
      )}
      <button
        type="button"
        aria-label={`Remove ${label}`}
        onClick={() => setConfirming(true)}
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-muted"
      >
        <Trash2 size={20} strokeWidth={2} />
      </button>
    </li>
  );
}
