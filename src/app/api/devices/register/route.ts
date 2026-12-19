import { DEVICE_COOKIE, devAutoApprove, getDevice, setDeviceCookie } from "@/lib/auth";
import { handle, ok, readJson } from "@/lib/api";
import { formatPairingCode } from "@/lib/pairing";
import { store } from "@/lib/store";
import { isRole } from "@/lib/validate";

export const dynamic = "force-dynamic";

/** An unpaired device asks for a pairing code. */
export const POST = handle(async (req) => {
  const body = await readJson(req);

  // Already registered (e.g. the page was reloaded)? Reuse that device.
  const existing = await getDevice(req.cookies.get(DEVICE_COOKIE)?.value);
  if (existing && existing.status !== "rejected") {
    return ok({ status: existing.status, role: existing.role, code: formatPairingCode(existing.code) });
  }

  const { device, secret } = await store.createPendingDevice();

  if (devAutoApprove() && isRole(body?.as)) {
    await store.approveDevice(device.id, body.as, body.as === "entry" ? "Dev iPad" : "Dev TV");
    device.status = "approved";
    device.role = body.as;
  }

  const res = ok({ status: device.status, role: device.role, code: formatPairingCode(device.code) }, 201);
  setDeviceCookie(res, secret);
  return res;
});
