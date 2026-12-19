import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api";
import { store, type Device, type DeviceRole } from "@/lib/store";

export const DEVICE_COOKIE = "grotto_device";
export const ADMIN_COOKIE = "grotto_admin";

const isProd = process.env.NODE_ENV === "production";
const ONE_YEAR = 60 * 60 * 24 * 365;
const ADMIN_TTL = 60 * 60 * 12; // 12 hours

// ── Devices ────────────────────────────────────────────────────────────────

export function setDeviceCookie(res: NextResponse, secret: string) {
  res.cookies.set(DEVICE_COOKIE, secret, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: ONE_YEAR,
  });
}

export async function getDevice(secret: string | undefined): Promise<Device | null> {
  if (!secret) return null;
  return store.getDeviceBySecret(secret);
}

/** Update lastSeenAt, but at most once a minute per device. */
async function touch(device: Device) {
  const last = device.lastSeenAt ? Date.parse(device.lastSeenAt) : 0;
  if (Date.now() - last > 60_000) await store.touchDevice(device.id);
}

/** Returns the approved device with this role, or a JSON 401/403 response. */
export async function requireDevice(
  req: NextRequest,
  role: DeviceRole,
): Promise<{ device: Device; error?: never } | { device?: never; error: Response }> {
  const device = await getDevice(req.cookies.get(DEVICE_COOKIE)?.value);
  if (!device || device.status !== "approved") {
    return { error: fail("This device is not paired.", 401) };
  }
  if (device.role !== role) {
    return { error: fail("This device is paired for a different screen.", 403) };
  }
  await touch(device);
  return { device };
}

/** Local testing only: skip pairing when DEV_AUTO_APPROVE=true. */
export function devAutoApprove(): boolean {
  return !isProd && process.env.DEV_AUTO_APPROVE === "true";
}

// ── Admin ──────────────────────────────────────────────────────────────────

function adminPin(): string | null {
  const pin = process.env.ADMIN_PIN?.trim();
  return pin && pin.length >= 6 ? pin : null;
}

function sign(exp: number, pin: string): string {
  return createHmac("sha256", pin).update(`grotto-admin:${exp}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function adminConfigured(): boolean {
  return adminPin() !== null;
}

export function checkPin(input: string): boolean {
  const pin = adminPin();
  return pin !== null && safeEqual(input, pin);
}

export function setAdminCookie(res: NextResponse) {
  const pin = adminPin();
  if (!pin) return;
  const exp = Math.floor(Date.now() / 1000) + ADMIN_TTL;
  res.cookies.set(ADMIN_COOKIE, `${exp}.${sign(exp, pin)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: isProd,
    path: "/",
    maxAge: ADMIN_TTL,
  });
}

/** True if the cookie value is a valid, unexpired admin session. */
export function isAdminCookie(value: string | undefined): boolean {
  const pin = adminPin();
  if (!pin || !value) return false;
  const [expStr, sig] = value.split(".");
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp * 1000 < Date.now() || !sig) return false;
  return safeEqual(sig, sign(exp, pin));
}

export function requireAdmin(req: NextRequest): Response | null {
  return isAdminCookie(req.cookies.get(ADMIN_COOKIE)?.value)
    ? null
    : fail("Admin login required.", 401);
}

// Slow down PIN guessing: 5 wrong tries locks login for a minute.
const attempts = { count: 0, lockedUntil: 0 };

export function loginLocked(): boolean {
  return Date.now() < attempts.lockedUntil;
}

export function recordLogin(success: boolean) {
  if (success) {
    attempts.count = 0;
    return;
  }
  attempts.count += 1;
  if (attempts.count >= 5) {
    attempts.count = 0;
    attempts.lockedUntil = Date.now() + 60_000;
  }
}
