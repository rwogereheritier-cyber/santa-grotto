export type DeviceRole = "entry" | "display";
export type DeviceStatus = "pending" | "approved" | "rejected";

export interface Device {
  id: string; // uuid
  code: string; // pairing code, e.g. "K74Q2"
  label: string | null; // e.g. "iPad 1", "Grotto TV"
  role: DeviceRole | null;
  status: DeviceStatus;
  tokenHash: string | null; // sha256 of the device secret
  lastSeenAt: string | null;
  createdAt: string;
}

export interface Visit {
  id: string; // uuid
  names: string[]; // the group: 1–6 people, each 1–18 chars
  name: string; // legacy: names joined "A, B & C" (max 24 chars)
  createdAt: string; // ISO
  shownAt: string; // ISO; the "current" visit = max(shownAt) today
  day: string; // 'YYYY-MM-DD' in Asia/Dubai
  deleted: boolean;
}

export interface DailyTotal {
  day: string; // 'YYYY-MM-DD' in Asia/Dubai
  people: number;
}

export interface CleanupResult {
  daysSaved: number; // days written to daily_stats
  visitsDeleted: number; // visit rows from before today
  devicesDeleted: number; // pending/rejected requests older than 24 h
}

export interface Store {
  // visits
  addVisit(names: string[]): Promise<Visit>; // names already cleaned
  listToday(): Promise<Visit[]>; // newest first, not deleted
  getCurrent(): Promise<Visit | null>; // today's max(shownAt), not deleted
  showAgain(id: string): Promise<Visit>; // sets shownAt = now
  removeVisit(id: string): Promise<void>; // soft delete
  clearToday(): Promise<void>;
  // devices
  createPendingDevice(): Promise<{ device: Device; secret: string }>;
  getDeviceBySecret(secret: string): Promise<Device | null>;
  listDevices(): Promise<Device[]>;
  approveDevice(id: string, role: DeviceRole, label: string): Promise<void>;
  rejectOrRemoveDevice(id: string): Promise<void>;
  touchDevice(id: string): Promise<void>;
  // retention
  /** Save each earlier day's total, then delete those visits and stale devices. */
  runCleanup(): Promise<CleanupResult>;
  /** People per day for the `days` days before today, newest first (0 if none). */
  listDailyTotals(days: number): Promise<DailyTotal[]>;
}

/** Thrown by a store when an id does not exist (API turns it into a 404). */
export class NotFoundError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}
