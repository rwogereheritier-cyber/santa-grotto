import { fail, ok, setDevFault, type FaultMode } from "@/lib/api";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Development only: make /api/visits/* misbehave to test error handling.
 * /api/dev/fault?mode=500 | html | off
 */
export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV === "production") return fail("Not found", 404);
  const mode = req.nextUrl.searchParams.get("mode");
  if (mode !== "500" && mode !== "html" && mode !== "off") {
    return fail("Use ?mode=500, ?mode=html or ?mode=off", 400);
  }
  setDevFault(mode as FaultMode);
  return ok({ mode });
}
