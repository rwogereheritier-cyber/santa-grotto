import { DEVICE_COOKIE, getDevice } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { formatPairingCode } from "@/lib/pairing";

export const dynamic = "force-dynamic";

/** { status, role } for this browser's device. "unpaired" if none. */
export const GET = handle(async (req) => {
  const device = await getDevice(req.cookies.get(DEVICE_COOKIE)?.value);
  if (!device || device.status === "rejected") {
    return ok({ status: "unpaired", role: null, code: null });
  }
  return ok({ status: device.status, role: device.role, code: formatPairingCode(device.code) });
});
