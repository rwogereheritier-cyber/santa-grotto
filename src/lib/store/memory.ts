import "server-only";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { generateDeviceSecret, generatePairingCode, hashSecret } from "@/lib/pairing";
import { legacyName } from "@/lib/names";
import { daysBefore, dubaiDay } from "@/lib/time";
import { NotFoundError, type Device, type DeviceRole, type Store, type Visit } from "./types";

// Phase A store: in-process Maps, mirrored to .data/store.json so data
// survives a dev-server restart. Not for production (Vercel has no disk).

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

interface State {
  visits: Map<string, Visit>;
  devices: Map<string, Device>;
  dailyStats: Map<string, number>; // day → people
}

function load(): State {
  const state: State = { visits: new Map(), devices: new Map(), dailyStats: new Map() };
  try {
    const raw = JSON.parse(readFileSync(DATA_FILE, "utf8")) as {
      visits?: Visit[];
      devices?: Device[];
      dailyStats?: Record<string, number>;
    };
    // Rows saved before groups existed have only `name`.
    for (const v of raw.visits ?? []) state.visits.set(v.id, { ...v, names: v.names ?? [v.name] });
    for (const d of raw.devices ?? []) state.devices.set(d.id, d);
    for (const [day, n] of Object.entries(raw.dailyStats ?? {})) state.dailyStats.set(day, n);
  } catch {
    // No file yet, or unreadable: start empty.
  }
  return state;
}

// Keep one copy across hot reloads in development.
const g = globalThis as unknown as { __grottoMemoryState?: State };
const state: State = (g.__grottoMemoryState ??= load());
state.dailyStats ??= new Map(); // a hot-reloaded state from before retention existed

function persist() {
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DATA_FILE}.tmp`;
    writeFileSync(
      tmp,
      JSON.stringify(
        {
          visits: [...state.visits.values()],
          devices: [...state.devices.values()],
          dailyStats: Object.fromEntries(state.dailyStats),
        },
        null,
        2,
      ),
    );
    renameSync(tmp, DATA_FILE);
  } catch (err) {
    // Memory stays the source of truth; a failed write must not break the app.
    console.error("[memory store] could not write", err);
  }
}

const byShownDesc = (a: Visit, b: Visit) => b.shownAt.localeCompare(a.shownAt);
const byCreatedDesc = (a: Visit, b: Visit) => b.createdAt.localeCompare(a.createdAt);

function todaysVisits(): Visit[] {
  const today = dubaiDay();
  return [...state.visits.values()].filter((v) => v.day === today && !v.deleted);
}

/** Strictly increasing timestamps, so two quick actions never tie. */
let lastStamp = 0;
function nowIso(): string {
  lastStamp = Math.max(Date.now(), lastStamp + 1);
  return new Date(lastStamp).toISOString();
}

export const memoryStore: Store = {
  async addVisit(names) {
    const now = nowIso();
    const visit: Visit = {
      id: randomUUID(),
      names: [...names],
      name: legacyName(names),
      createdAt: now,
      shownAt: now,
      day: dubaiDay(),
      deleted: false,
    };
    state.visits.set(visit.id, visit);
    persist();
    return visit;
  },

  async listToday() {
    return todaysVisits().sort(byCreatedDesc);
  },

  async getCurrent() {
    return todaysVisits().sort(byShownDesc)[0] ?? null;
  },

  async showAgain(id) {
    const visit = state.visits.get(id);
    if (!visit || visit.deleted || visit.day !== dubaiDay()) throw new NotFoundError("Name not found");
    visit.shownAt = nowIso();
    persist();
    return visit;
  },

  async removeVisit(id) {
    const visit = state.visits.get(id);
    if (!visit || visit.deleted) throw new NotFoundError("Name not found");
    visit.deleted = true;
    persist();
  },

  async clearToday() {
    for (const v of todaysVisits()) v.deleted = true;
    persist();
  },

  async createPendingDevice() {
    const taken = new Set([...state.devices.values()].map((d) => d.code));
    let code = generatePairingCode();
    while (taken.has(code)) code = generatePairingCode();
    const secret = generateDeviceSecret();
    const device: Device = {
      id: randomUUID(),
      code,
      label: null,
      role: null,
      status: "pending",
      tokenHash: hashSecret(secret),
      lastSeenAt: null,
      createdAt: nowIso(),
    };
    state.devices.set(device.id, device);
    persist();
    return { device, secret };
  },

  async getDeviceBySecret(secret) {
    const hash = hashSecret(secret);
    for (const d of state.devices.values()) if (d.tokenHash === hash) return d;
    return null;
  },

  async listDevices() {
    return [...state.devices.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async approveDevice(id: string, role: DeviceRole, label: string) {
    const device = state.devices.get(id);
    if (!device || device.status === "rejected") throw new NotFoundError("Device not found");
    device.status = "approved";
    device.role = role;
    device.label = label;
    persist();
  },

  async rejectOrRemoveDevice(id) {
    const device = state.devices.get(id);
    if (!device) throw new NotFoundError("Device not found");
    device.status = "rejected";
    device.tokenHash = null; // the old secret stops working immediately
    persist();
  },

  async touchDevice(id) {
    const device = state.devices.get(id);
    if (!device) return;
    device.lastSeenAt = new Date().toISOString();
    persist();
  },

  async runCleanup() {
    const today = dubaiDay();
    const totals = new Map<string, number>();
    let visitsDeleted = 0;
    for (const v of [...state.visits.values()]) {
      if (v.day >= today) continue;
      if (!v.deleted) totals.set(v.day, (totals.get(v.day) ?? 0) + v.names.length);
      state.visits.delete(v.id);
      visitsDeleted++;
    }
    for (const [day, n] of totals) state.dailyStats.set(day, n);

    const cutoff = Date.now() - 24 * 60 * 60_000;
    let devicesDeleted = 0;
    for (const d of [...state.devices.values()]) {
      if (d.status !== "approved" && Date.parse(d.createdAt) < cutoff) {
        state.devices.delete(d.id);
        devicesDeleted++;
      }
    }
    persist();
    return { daysSaved: totals.size, visitsDeleted, devicesDeleted };
  },

  async listDailyTotals(count) {
    const today = dubaiDay();
    return daysBefore(today, count).map((day) => {
      let people = state.dailyStats.get(day) ?? 0;
      for (const v of state.visits.values()) if (v.day === day && !v.deleted) people += v.names.length;
      return { day, people };
    });
  },
};
