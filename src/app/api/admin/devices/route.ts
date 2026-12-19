import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/api";
import { formatPairingCode } from "@/lib/pairing";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const devices = (await store.listDevices())
    .filter((d) => d.status !== "rejected")
    // Never send token hashes to the browser.
    .map(({ tokenHash: _omit, ...d }) => ({ ...d, code: formatPairingCode(d.code) }));
  return ok({ devices });
});
