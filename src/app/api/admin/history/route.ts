import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** People per day for the last 7 days before today, newest first. */
export const GET = handle(async (req) => {
  const denied = requireAdmin(req);
  if (denied) return denied;
  return ok({ days: await store.listDailyTotals(7) });
});
