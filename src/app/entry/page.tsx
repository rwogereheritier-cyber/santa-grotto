"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BrandImage } from "@/components/BrandImage";
import { StatusDot } from "@/components/StatusDot";
import { Toast, type ToastMessage } from "@/components/Toast";
import { useTodayVisits } from "@/hooks/useTodayVisits";
import { fetchJson, handleAuthFailure } from "@/lib/fetchJson";
import type { Visit } from "@/lib/store/types";
import { cleanName, NAME_MAX } from "@/lib/validate";

const SEND_ERROR = "Couldn't send. Check Wi-Fi and try again.";

export default function EntryPage() {
  const { visits, currentId, live, refresh } = useTodayVisits();
  const [name, setName] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toastId = useRef(0);

  // Hide the toast after 2 s.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (kind: ToastMessage["kind"], text: string) =>
    setToast({ id: ++toastId.current, kind, text });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = cleanName(name);
    if (!clean || sending) {
      inputRef.current?.focus();
      return;
    }
    setSending(true);
    const res = await fetchJson("/api/visits", { method: "POST", body: { name: clean } });
    setSending(false);
    if (res.ok) {
      showToast("success", `${clean} is on Santa's screen`);
      setName("");
      refresh();
    } else if (!handleAuthFailure(res.status)) {
      // Keep the typed name so staff can just tap again.
      showToast("error", res.status === 400 ? res.error : SEND_ERROR);
    }
    inputRef.current?.focus();
  }

  async function showAgain(v: Visit) {
    const res = await fetchJson(`/api/visits/${v.id}/show`, { method: "POST" });
    if (res.ok) {
      showToast("success", `${v.name} is on Santa's screen`);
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

  return (
    <main className="min-h-dvh bg-snow">
      <StatusDot live={live} withLabel className="fixed right-5 top-5" />

      <div className="mx-auto flex max-w-[480px] flex-col px-6 pb-16 pt-12">
        <p className="text-center text-xs font-medium uppercase tracking-[0.3em] text-muted">Ski Dubai</p>

        <div className="mt-6 flex items-center justify-center gap-4">
          <BrandImage kind="santa" className="h-16 w-16" />
          <h1 className="font-display text-[52px] leading-none text-grotto-red">Santa&apos;s Grotto</h1>
          <BrandImage kind="holly" className="h-16 w-16" />
        </div>

        <p className="mt-4 text-center text-base text-muted">Type the child&apos;s name for Santa&apos;s screen.</p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3">
          <label htmlFor="child-name" className="sr-only">
            Child&apos;s name
          </label>
          <input
            id="child-name"
            ref={inputRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Child's name"
            autoFocus
            maxLength={NAME_MAX}
            autoCapitalize="words"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            className="h-16 w-full rounded-[24px] border-2 border-line bg-snow px-5 text-center text-[22px] font-bold text-ink outline-none transition-colors placeholder:font-medium placeholder:text-muted/70 focus:border-grotto-red"
          />
          <button
            type="submit"
            disabled={sending || !name.trim()}
            className="h-14 w-full rounded-full bg-grotto-red text-lg font-medium text-white transition-opacity active:opacity-85 disabled:opacity-40"
          >
            {sending ? "Sending…" : "Add name"}
          </button>
        </form>

        <section className="mt-12">
          <div className="mb-3 flex items-baseline justify-between px-1">
            <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-holly">Today</h2>
            {visits && visits.length > 0 && <span className="text-sm text-muted">{visits.length}</span>}
          </div>

          {visits === null ? (
            <p className="px-1 text-muted">{live ? "Loading today's names…" : "Can't load the list yet."}</p>
          ) : visits.length === 0 ? (
            <p className="rounded-[24px] border-2 border-line px-5 py-6 text-center text-muted">No names yet today.</p>
          ) : (
            <ul className="divide-y-2 divide-line overflow-hidden rounded-[24px] border-2 border-line">
              {visits.map((v) => (
                <VisitRow
                  key={v.id}
                  visit={v}
                  onScreen={v.id === currentId}
                  onShowAgain={() => showAgain(v)}
                  onRemove={() => remove(v)}
                />
              ))}
            </ul>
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

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    await action();
    setBusy(false);
    setConfirming(false);
  };

  if (confirming) {
    return (
      <li className="flex items-center gap-2 bg-red-soft py-2 pl-5 pr-2">
        <span className="min-w-0 flex-1 truncate font-medium text-ink">Remove {visit.name}?</span>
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
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="truncate text-lg font-medium text-ink">{visit.name}</span>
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
        aria-label={`Remove ${visit.name}`}
        onClick={() => setConfirming(true)}
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-muted"
      >
        <Trash2 size={20} strokeWidth={2} />
      </button>
    </li>
  );
}
