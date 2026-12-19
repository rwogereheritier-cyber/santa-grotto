import { adminConfigured, checkPin, loginLocked, recordLogin, setAdminCookie } from "@/lib/auth";
import { fail, handle, ok, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

export const POST = handle(async (req) => {
  if (!adminConfigured()) return fail("ADMIN_PIN is not set (6+ digits) on the server.", 500);
  if (loginLocked()) return fail("Too many tries. Wait a minute and try again.", 429);
  const body = await readJson(req);
  const pin = typeof body?.pin === "string" ? body.pin.trim() : "";
  const good = checkPin(pin);
  recordLogin(good);
  if (!good) return fail("Wrong PIN.", 401);
  const res = ok({});
  setAdminCookie(res);
  return res;
});
