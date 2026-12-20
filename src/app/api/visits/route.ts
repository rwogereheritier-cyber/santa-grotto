import { requireDevice } from "@/lib/auth";
import { fail, handle, ok, readJson } from "@/lib/api";
import { cleanNames } from "@/lib/names";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Add a group of 1–6 names. It becomes the one on the TV. */
export const POST = handle(async (req) => {
  const auth = await requireDevice(req, "entry");
  if (auth.error) return auth.error;
  const body = await readJson(req);
  const result = cleanNames(body?.names);
  if (!result.ok) return fail(result.error, 400);
  const visit = await store.addVisit(result.names);
  return ok({ visit }, 201);
});
