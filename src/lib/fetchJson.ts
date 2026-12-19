// The one way the browser talks to our API. It never throws and never hangs:
// every outcome comes back as a FetchResult.

export type FetchResult<T> =
  | { ok: true; status: number; data: T }
  | {
      ok: false;
      status: number; // 0 = never reached the server
      kind: "network" | "timeout" | "http" | "parse";
      error: string;
    };

interface Options {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  timeoutMs?: number;
}

export async function fetchJson<T>(url: string, opts: Options = {}): Promise<FetchResult<T>> {
  const { method = "GET", body, timeoutMs = 5000 } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    // Check the content type BEFORE parsing: error pages are often HTML.
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("application/json")) {
      return { ok: false, status: res.status, kind: "parse", error: `Expected JSON, got ${type || "nothing"}` };
    }

    let data: unknown;
    try {
      data = await res.json();
    } catch {
      return { ok: false, status: res.status, kind: "parse", error: "Invalid JSON" };
    }

    const payload = data as { ok?: boolean; error?: unknown } | null;
    if (!res.ok || !payload || payload.ok === false) {
      const error = typeof payload?.error === "string" ? payload.error : `HTTP ${res.status}`;
      return { ok: false, status: res.status, kind: "http", error };
    }

    return { ok: true, status: res.status, data: data as T };
  } catch (err) {
    const timedOut = controller.signal.aborted;
    return {
      ok: false,
      status: 0,
      kind: timedOut ? "timeout" : "network",
      error: timedOut ? "Request timed out" : err instanceof Error ? err.message : "Network error",
    };
  } finally {
    clearTimeout(timer);
  }
}

/** Send the device back to pairing (401) or to its own screen (403). */
export function handleAuthFailure(status: number): boolean {
  if (status === 401) {
    window.location.replace("/pair");
    return true;
  }
  if (status === 403) {
    window.location.replace("/");
    return true;
  }
  return false;
}

/** 2 s → 4 s → 8 s → 15 s (max). `failures` starts at 1. */
export function backoffMs(failures: number): number {
  return Math.min(2000 * 2 ** (failures - 1), 15000);
}
