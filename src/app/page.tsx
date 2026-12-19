import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEVICE_COOKIE, getDevice } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Send each device to its own screen, or to pairing. */
export default async function Home() {
  const secret = (await cookies()).get(DEVICE_COOKIE)?.value;
  const device = await getDevice(secret).catch(() => null);
  if (device?.status === "approved") {
    redirect(device.role === "entry" ? "/entry" : "/display");
  }
  redirect("/pair");
}
