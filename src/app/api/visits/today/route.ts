import { requireDevice } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Today's names for the iPad list, which one is on screen, and the server clock. */
export const GET = handle(async (req) => {
  const auth = await requireDevice(req, "entry");
  if (auth.error) return auth.error;
  const [visits, current] = await Promise.all([store.listToday(), store.getCurrent()]);
  return ok({ visits, currentId: current?.id ?? null, serverTime: new Date().toISOString() });
});
