import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const [visits, current] = await Promise.all([store.listToday(), store.getCurrent()]);
  return ok({ visits, currentId: current?.id ?? null });
});
