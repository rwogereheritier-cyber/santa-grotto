"use client";

import { useState, type FormEvent } from "react";
import { fetchJson } from "@/lib/fetchJson";

export function AdminLogin() {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pin.trim() || busy) return;
    setBusy(true);
    setError(null);
    const res = await fetchJson("/api/admin/login", { method: "POST", body: { pin } });
    setBusy(false);
    if (res.ok) {
      window.location.reload();
    } else {
      setPin("");
      setError(res.status === 0 ? "Can't reach the server. Try again." : res.error);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-marshmallow px-6">
      <form
        onSubmit={onSubmit}
        className="flex w-full max-w-[360px] flex-col gap-4 rounded-[24px] border-2 border-line bg-snow p-8"
      >
        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted">Santa&apos;s Grotto</p>
          <h1 className="mt-2 text-2xl font-bold text-ink">Admin</h1>
        </div>
        <label htmlFor="pin" className="sr-only">
          Admin PIN
        </label>
        <input
          id="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          autoFocus
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="PIN"
          className="h-14 rounded-[24px] border-2 border-line px-5 text-center text-xl font-bold tracking-[0.3em] outline-none focus:border-grotto-red"
        />
        {error && <p className="text-center text-sm font-medium text-grotto-red">{error}</p>}
        <button
          type="submit"
          disabled={busy || !pin.trim()}
          className="h-14 rounded-full bg-grotto-red font-medium text-white disabled:opacity-40"
        >
          {busy ? "Checking…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
