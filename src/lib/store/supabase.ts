import "server-only";
import type { Store } from "./types";

// Phase B (tomorrow): implement the same Store interface with
// @supabase/supabase-js, using SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
// The service role key must never reach the browser (no NEXT_PUBLIC_ prefix).
// SQL for the tables is in section 9 of the build guide.

function notYet(): never {
  throw new Error("Supabase store is not built yet (Phase B). Set STORE_DRIVER=memory.");
}

export const supabaseStore: Store = {
  addVisit: notYet,
  listToday: notYet,
  getCurrent: notYet,
  showAgain: notYet,
  removeVisit: notYet,
  clearToday: notYet,
  createPendingDevice: notYet,
  getDeviceBySecret: notYet,
  listDevices: notYet,
  approveDevice: notYet,
  rejectOrRemoveDevice: notYet,
  touchDevice: notYet,
};
