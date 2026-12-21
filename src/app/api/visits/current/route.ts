import { requireDevice } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { isRecent, NICE_LIST_ROWS } from "@/lib/config";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Everything the TV needs in one call:
 * - current: the group on the welcome sign (latest shownAt today)
 * - todayCount: people today (not visits), for the badge
 * - recent: up to 6 people from groups shown in the last RECENT_WINDOW_MIN
 *   minutes, the current group first (latest: true, shown in red), then the
 *   others by shownAt, newest first. Empty = "Santa is getting ready…".
 */
export const GET = handle(async (req) => {
  const auth = await requireDevice(req, "display");
  if (auth.error) return auth.error;

  const now = Date.now();
  const visits = await store.listToday();
  const byShown = [...visits].sort((a, b) => b.shownAt.localeCompare(a.shownAt));
  const current = byShown[0] ?? null;

  const recent = byShown
    .filter((v) => isRecent(v.shownAt, now))
    .flatMap((v) => v.names.map((name) => ({ name, latest: v.id === current?.id })))
    .slice(0, NICE_LIST_ROWS);

  return ok({
    current: current ? { id: current.id, names: current.names, shownAt: current.shownAt } : null,
    todayCount: visits.reduce((sum, v) => sum + v.names.length, 0),
    recent,
    serverTime: new Date(now).toISOString(),
  });
});
