import { requireDevice } from "@/lib/auth";
import { fail, handle, ok, readJson } from "@/lib/api";
import { store } from "@/lib/store";
import { cleanName, NAME_MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

/** Add a name. It becomes the one on the TV. */
export const POST = handle(async (req) => {
  const auth = await requireDevice(req, "entry");
  if (auth.error) return auth.error;
  const body = await readJson(req);
  const name = cleanName(body?.name);
  if (!name) return fail(`Name must be 1 to ${NAME_MAX} characters.`, 400);
  const visit = await store.addVisit(name);
  return ok({ visit }, 201);
});
