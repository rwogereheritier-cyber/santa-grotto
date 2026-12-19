import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { NotFoundError } from "@/lib/store/types";

// Every API response is JSON, never HTML, and never cached.

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export function ok<T extends Record<string, unknown>>(data: T, status = 200) {
  return NextResponse.json({ ok: true, ...data }, { status, headers: NO_STORE });
}

export function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status, headers: NO_STORE });
}

/** Parse a JSON body; returns null instead of throwing on bad input. */
export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    return body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Wrap a route handler so any thrown error still becomes a JSON response. */
export function handle<C>(fn: (req: NextRequest, ctx: C) => Promise<Response>) {
  return async (req: NextRequest, ctx: C): Promise<Response> => {
    try {
      const fault = devFault(req);
      if (fault) return fault;
      return await fn(req, ctx);
    } catch (err) {
      if (err instanceof NotFoundError) return fail(err.message, 404);
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, err);
      return fail("Something went wrong on the server.", 500);
    }
  };
}

// ── Development-only fault injection (for testing the TV and iPad) ─────────
// Toggle with GET /api/dev/fault?mode=500|html|off. Ignored in production.

export type FaultMode = "500" | "html" | "off";
const g = globalThis as unknown as { __grottoFault?: FaultMode };

export function setDevFault(mode: FaultMode) {
  g.__grottoFault = mode;
}

function devFault(req: NextRequest): Response | null {
  if (process.env.NODE_ENV === "production") return null;
  if (!req.nextUrl.pathname.startsWith("/api/visits")) return null;
  if (g.__grottoFault === "500") return fail("Injected test fault", 500);
  if (g.__grottoFault === "html") {
    return new Response("<!DOCTYPE html><html><body>Injected HTML error</body></html>", {
      status: 502,
      headers: { "Content-Type": "text/html", ...NO_STORE },
    });
  }
  return null;
}
