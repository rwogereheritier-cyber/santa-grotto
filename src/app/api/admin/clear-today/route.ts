import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

export const POST = handle(async (req) => {
  const denied = requireAdmin(req);
  if (denied) return denied;
  await store.clearToday();
  return ok({});
});
