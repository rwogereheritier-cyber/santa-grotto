"use client";

import { useEffect } from "react";

// Safety net: if a screen ever crashes while rendering, show a calm message
// and recover by itself instead of leaving a blank screen.
export default function ErrorScreen({ retry }: { retry: () => void }) {
  useEffect(() => {
    const t = setTimeout(() => retry(), 5000);
    return () => clearTimeout(t);
  }, [retry]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-snow">
      <p className="font-display text-5xl text-muted">Santa is getting ready…</p>
    </main>
  );
}
