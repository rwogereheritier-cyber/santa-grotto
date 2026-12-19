import { requireDevice } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** The name the TV should show right now. */
export const GET = handle(async (req) => {
  const auth = await requireDevice(req, "display");
  if (auth.error) return auth.error;
  const v = await store.getCurrent();
  return ok({
    current: v ? { id: v.id, name: v.name, shownAt: v.shownAt } : null,
    serverTime: new Date().toISOString(),
  });
});
