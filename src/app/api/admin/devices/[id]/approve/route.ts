import { requireAdmin } from "@/lib/auth";
import { fail, handle, ok, readJson } from "@/lib/api";
import { store } from "@/lib/store";
import { cleanLabel, isRole } from "@/lib/validate";

export const dynamic = "force-dynamic";

export const POST = handle(async (req, ctx: RouteContext<"/api/admin/devices/[id]/approve">) => {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = await readJson(req);
  if (!isRole(body?.role)) return fail("Role must be 'entry' or 'display'.", 400);
  const label = cleanLabel(body.label, body.role === "entry" ? "iPad" : "Grotto TV");
  await store.approveDevice(id, body.role, label);
  return ok({});
});
