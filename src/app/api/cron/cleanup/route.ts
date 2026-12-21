import { createHash, timingSafeEqual } from "node:crypto";
import { fail, handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Nightly cleanup, run by Vercel Cron at 23:00 UTC (03:00 Dubai, see vercel.json).
 * Vercel sends "Authorization: Bearer <CRON_SECRET>"; anything else gets a 401.
 * Saves each earlier day's total in daily_stats, deletes visits from before
 * today (Asia/Dubai) and pending/rejected devices older than 24 h.
 */
export const GET = handle(async (req) => {
  if (!authorised(req.headers.get("authorization"))) return fail("Unauthorized", 401);
  const result = await store.runCleanup();
  console.log("[cron/cleanup]", result);
  return ok({ ...result });
});

function authorised(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false; // no secret set: the route stays shut
  // Compare fixed-length hashes so the check takes the same time either way.
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
}
