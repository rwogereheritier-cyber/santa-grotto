// Shared settings for the iPad and the TV. Safe to import anywhere.

/** How long a group stays in the iPad's Today list and on the TV's Nice List. */
export const RECENT_WINDOW_MIN = 5;
export const RECENT_WINDOW_MS = RECENT_WINDOW_MIN * 60_000;

/** Most groups the iPad lists before the rest fold into "Earlier today". */
export const IPAD_RECENT_MAX = 8;

/** Most people on the TV's Nice List. */
export const NICE_LIST_ROWS = 6;

/** True if this shownAt is inside the recent window at `nowMs`. */
export function isRecent(shownAt: string, nowMs: number): boolean {
  return nowMs - Date.parse(shownAt) < RECENT_WINDOW_MS;
}
