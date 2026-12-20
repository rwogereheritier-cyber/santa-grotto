import { requireDevice } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

const NICE_LIST_ROWS = 6;

/**
 * Everything the TV needs in one call:
 * - current: the group on the welcome sign (latest shownAt today)
 * - todayCount: people today (not visits)
 * - recent: the 6 most recent people for the Nice List, the current group
 *   first (latest: true, shown in red), then everyone else, newest first
 */
export const GET = handle(async (req) => {
  const auth = await requireDevice(req, "display");
  if (auth.error) return auth.error;

  const visits = await store.listToday(); // newest first
  const current = visits.reduce<(typeof visits)[number] | null>(
    (best, v) => (!best || v.shownAt > best.shownAt ? v : best),
    null,
  );

  const recent = [
    ...(current?.names ?? []).map((name) => ({ name, latest: true })),
    ...visits
      .filter((v) => v.id !== current?.id)
      .flatMap((v) => v.names.map((name) => ({ name, latest: false }))),
  ].slice(0, NICE_LIST_ROWS);

  return ok({
    current: current ? { id: current.id, names: current.names, shownAt: current.shownAt } : null,
    todayCount: visits.reduce((sum, v) => sum + v.names.length, 0),
    recent,
    serverTime: new Date().toISOString(),
  });
});
