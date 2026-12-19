import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Reject a pending device or remove an approved one. Takes effect at once. */
export const DELETE = handle(async (req, ctx: RouteContext<"/api/admin/devices/[id]">) => {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  await store.rejectOrRemoveDevice(id);
  return ok({});
});
