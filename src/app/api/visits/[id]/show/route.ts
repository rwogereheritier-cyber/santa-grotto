import { requireDevice } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Put an earlier name back on the TV. */
export const POST = handle(async (req, ctx: RouteContext<"/api/visits/[id]/show">) => {
  const auth = await requireDevice(req, "entry");
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const visit = await store.showAgain(id);
  return ok({ visit });
});
