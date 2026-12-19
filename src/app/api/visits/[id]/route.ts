import { requireDevice } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Remove a name from today's list (soft delete). */
export const DELETE = handle(async (req, ctx: RouteContext<"/api/visits/[id]">) => {
  const auth = await requireDevice(req, "entry");
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  await store.removeVisit(id);
  return ok({});
});
