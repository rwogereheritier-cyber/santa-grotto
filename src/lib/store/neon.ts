import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { generateDeviceSecret, generatePairingCode, hashSecret } from "@/lib/pairing";
import { legacyName } from "@/lib/names";
import { daysBefore, dubaiDay } from "@/lib/time";
import { NotFoundError, type Device, type DeviceRole, type Store, type Visit } from "./types";

// Phase B store: Neon Postgres over HTTP (one request per query, no pool to
// manage, works on Vercel). Server-only: DATABASE_URL never reaches the
// browser. Tables: db/schema.sql.

let client: NeonQueryFunction<false, false> | undefined;

function sql() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set (needed for STORE_DRIVER=neon).");
    client = neon(url);
  }
  return client;
}

// ── Row mapping ────────────────────────────────────────────────────────────
// Dates are cast to text in SQL so the driver never turns them into local
// JS Dates; timestamps are normalised to ISO strings here.

type Row = Record<string, unknown>;

const iso = (v: unknown) => new Date(v as string | Date).toISOString();
const isoOrNull = (v: unknown) => (v == null ? null : iso(v));

function toVisit(r: Row): Visit {
  return {
    id: r.id as string,
    names: (r.names as string[] | null) ?? [r.name as string],
    name: r.name as string,
    createdAt: iso(r.created_at),
    shownAt: iso(r.shown_at),
    day: r.day as string,
    deleted: r.deleted as boolean,
  };
}

function toDevice(r: Row): Device {
  return {
    id: r.id as string,
    code: r.code as string,
    label: (r.label as string | null) ?? null,
    role: (r.role as DeviceRole | null) ?? null,
    status: r.status as Device["status"],
    tokenHash: (r.token_hash as string | null) ?? null,
    lastSeenAt: isoOrNull(r.last_seen_at),
    createdAt: iso(r.created_at),
  };
}

// Postgres rejects a malformed uuid with an error; to the API it's just "not found".
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (id: string) => UUID.test(id);

// clock_timestamp() (not now()) so two quick actions never share a timestamp.
const VISIT_COLS = "id, names, name, day::text as day, created_at, shown_at, deleted";
const DEVICE_COLS = "id, code, label, role, status, token_hash, last_seen_at, created_at";

export const neonStore: Store = {
  async addVisit(names) {
    const rows = await sql().query(
      `insert into visits (names, name, day, created_at, shown_at)
       values ($1::text[], $2, $3::date, clock_timestamp(), clock_timestamp())
       returning ${VISIT_COLS}`,
      [names, legacyName(names), dubaiDay()],
    );
    return toVisit(rows[0]);
  },

  async listToday() {
    const rows = await sql().query(
      `select ${VISIT_COLS} from visits
       where day = $1::date and not deleted
       order by created_at desc`,
      [dubaiDay()],
    );
    return rows.map(toVisit);
  },

  async getCurrent() {
    const rows = await sql().query(
      `select ${VISIT_COLS} from visits
       where day = $1::date and not deleted
       order by shown_at desc limit 1`,
      [dubaiDay()],
    );
    return rows[0] ? toVisit(rows[0]) : null;
  },

  async showAgain(id) {
    if (!isUuid(id)) throw new NotFoundError("Name not found");
    const rows = await sql().query(
      `update visits set shown_at = clock_timestamp()
       where id = $1 and day = $2::date and not deleted
       returning ${VISIT_COLS}`,
      [id, dubaiDay()],
    );
    if (!rows[0]) throw new NotFoundError("Name not found");
    return toVisit(rows[0]);
  },

  async removeVisit(id) {
    if (!isUuid(id)) throw new NotFoundError("Name not found");
    const rows = await sql().query(
      `update visits set deleted = true where id = $1 and not deleted returning id`,
      [id],
    );
    if (!rows[0]) throw new NotFoundError("Name not found");
  },

  async clearToday() {
    await sql().query(`update visits set deleted = true where day = $1::date and not deleted`, [
      dubaiDay(),
    ]);
  },

  async createPendingDevice() {
    const secret = generateDeviceSecret();
    // Codes are unique in the table; on the rare clash, just try another.
    for (let attempt = 0; attempt < 5; attempt++) {
      const rows = await sql().query(
        `insert into devices (code, token_hash) values ($1, $2)
         on conflict (code) do nothing
         returning ${DEVICE_COLS}`,
        [generatePairingCode(), hashSecret(secret)],
      );
      if (rows[0]) return { device: toDevice(rows[0]), secret };
    }
    throw new Error("Could not find a free pairing code.");
  },

  async getDeviceBySecret(secret) {
    const rows = await sql().query(`select ${DEVICE_COLS} from devices where token_hash = $1`, [
      hashSecret(secret),
    ]);
    return rows[0] ? toDevice(rows[0]) : null;
  },

  async listDevices() {
    const rows = await sql().query(`select ${DEVICE_COLS} from devices order by created_at desc`);
    return rows.map(toDevice);
  },

  async approveDevice(id, role, label) {
    if (!isUuid(id)) throw new NotFoundError("Device not found");
    const rows = await sql().query(
      `update devices set status = 'approved', role = $2, label = $3
       where id = $1 and status <> 'rejected' returning id`,
      [id, role, label],
    );
    if (!rows[0]) throw new NotFoundError("Device not found");
  },

  async rejectOrRemoveDevice(id) {
    if (!isUuid(id)) throw new NotFoundError("Device not found");
    // Clearing the hash makes the old secret stop working immediately.
    const rows = await sql().query(
      `update devices set status = 'rejected', token_hash = null where id = $1 returning id`,
      [id],
    );
    if (!rows[0]) throw new NotFoundError("Device not found");
  },

  async touchDevice(id) {
    if (!isUuid(id)) return;
    await sql().query(`update devices set last_seen_at = now() where id = $1`, [id]);
  },

  async runCleanup() {
    // One statement, so it is all-or-nothing: the totals are saved in the
    // same transaction that deletes the rows they came from. Every CTE sees
    // the table as it was before the statement, so `totals` still reads the
    // rows `old_visits` deletes. Re-running is safe: a saved day has no rows
    // left, and a day still holding rows gets its full total rewritten.
    const rows = await sql().query(
      `with totals as (
         insert into daily_stats (day, people_count)
         select day, sum(cardinality(names))::int from visits
         where day < $1::date and not deleted
         group by day
         on conflict (day) do update set people_count = excluded.people_count
         returning 1
       ),
       old_visits as (delete from visits where day < $1::date returning 1),
       old_devices as (
         delete from devices
         where status in ('pending', 'rejected') and created_at < now() - interval '24 hours'
         returning 1
       )
       select (select count(*) from totals)::int as days_saved,
              (select count(*) from old_visits)::int as visits_deleted,
              (select count(*) from old_devices)::int as devices_deleted`,
      [dubaiDay()],
    );
    const r = rows[0];
    return {
      daysSaved: r.days_saved as number,
      visitsDeleted: r.visits_deleted as number,
      devicesDeleted: r.devices_deleted as number,
    };
  },

  async listDailyTotals(count) {
    const today = dubaiDay();
    const days = daysBefore(today, count);
    // Saved totals, plus any earlier day the nightly cleanup hasn't reached yet.
    const rows = await sql().query(
      `select day::text as day, sum(n)::int as people from (
         select day, people_count as n from daily_stats where day >= $1::date and day < $2::date
         union all
         select day, cardinality(names) from visits where day >= $1::date and day < $2::date and not deleted
       ) t group by day`,
      [days[days.length - 1], today],
    );
    const byDay = new Map(rows.map((r) => [r.day as string, r.people as number]));
    return days.map((day) => ({ day, people: byDay.get(day) ?? 0 }));
  },
};
