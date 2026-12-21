# Santa's Grotto Screens: Master Build Guide

> **For the AI coding agent in VS Code.** Read this whole file before writing any code.
> The project owner is HIRWA (UI/UX lead). He is strong on product and design, lighter on hands-on coding.
> Explain each step in one or two plain sentences, show the commands, and ask before anything destructive.

---

## 0. Mission

Rebuild the Ski Dubai "Santa's Grotto" name screens so they **never get stuck loading**.

**The flow (this is the whole product):**
1. A staff member types a child's name on an **iPad** (Chrome browser).
2. The name appears on the **Grotto TV** on a welcome sign: "WELCOME TO SANTA'S GROTTO · ALEXIA".
3. The TV shows **one name at a time**, the most recent one.

**Why the old one failed:** the TV page waited on an API that returned errors or invalid JSON, and it had no error handling, so it spun forever. **Never repeat this.** Every screen must handle loading, error and offline states explicitly.

---

## 1. Build order: tonight vs. tomorrow

| Phase | When | What |
|---|---|---|
| **A: Finish the system** | **Now** | Full app running locally with a **local data store** (no Supabase yet). All 4 screens, branding, device pairing, error handling. |
| B: Supabase | Tomorrow | Swap the local store for Supabase (one file changes). Run the SQL in §9. |
| C: GitHub + Vercel | Tomorrow | Push the repo, deploy, set env vars, test on the real iPad and TV. |
| D: Christmas email | Later, only after Ski Dubai approves | Optional parent email and a Santa thank-you on 25 Dec. See §11. |

**Rule:** all data access goes through `lib/store/` (§6). Pages and API routes never talk to a database directly. That way Phase B is a one-file swap.

---

## 2. Tech stack (fixed, don't change it)

- **Next.js** (latest stable, App Router, TypeScript, `src/` directory)
- **Tailwind CSS** for styling
- **next/font/google** for fonts (Caveat Brush, Rubik)
- **Supabase** (Postgres) for the database in Phase B, server-side only
- **Vercel** hosting, **GitHub** repo
- Package manager: **npm**

**No** extra UI libraries, state managers or animation libraries. Use CSS animations. Line icons: `lucide-react` is the only allowed icon package.

---

## 3. Scaffold (Phase A, step 1)

```bash
npx create-next-app@latest santa-grotto --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd santa-grotto
npm install lucide-react
npm run dev
```

Confirm `http://localhost:3000` opens before continuing.

---

## 4. Brand system (from the approved brand board)

### Colours
Put these in `tailwind.config` / CSS variables in `globals.css`:

| Token | Hex | Use |
|---|---|---|
| `snow` | `#FFFFFF` | Main background, cards (~70% of every screen) |
| `marshmallow` | `#FFFBF2` | Soft page tint |
| `grotto-red` | `#B11E31` | Titles, the child's name, primary button |
| `red-soft` | `#FBE9EB` | Red tags / backgrounds |
| `holly` | `#166138` | Small labels, success states |
| `holly-soft` | `#E7F1EB` | Green tags |
| `fairy` | `#F8AD1E` | Tiny highlights only (lights, underline) |
| `ink` | `#2A2A2A` | Body text |
| `muted` | `#8C857D` | Secondary text |
| `line` | `#EFEAE3` | Borders, dividers |

### Fonts
- **Display:** `Caveat Brush`, used **only** for titles and the child's name.
- **UI:** `Rubik` 400 / 500 / 700, for everything else.
- Load both with `next/font/google` and expose them as CSS variables (`--font-display`, `--font-ui`).

### Icons and images
- Decoration: the original **3D Santa** and **holly** PNGs in `public/img/` (`santa.png`, `holly.png`). HIRWA will provide the files. Until then, use a neutral placeholder `<div>`, **not emoji**.
- At most **two** 3D decorations per screen.
- Interface icons: `lucide-react`, 2 px stroke, rounded.

### Style rules
- White cards, **24 px** corners, **pill** buttons, 2 px soft borders, no heavy shadows.
- Red is for **words and buttons**, never large background areas.
- Motion is soft only: slow snow on the TV, and a 400 ms fade/slide when the name changes.
- Minimum touch target on the iPad: **56 px** tall.

---

## 5. Screens and routes

| Route | Device | Purpose |
|---|---|---|
| `/entry` | iPad (portrait) | Type a name and submit |
| `/display` | Grotto TV (16:9 landscape, full screen) | Shows the current name on the welcome sign |
| `/admin` | HIRWA's phone/laptop | Approve devices, view and clear today's names |
| `/pair` | Any new device | Shows a pairing code until an admin approves it |
| `/` | none | Redirects to `/pair` if unpaired, else to the device's screen |

### 5.1 `/entry` (iPad)
- Background `snow`. Centred column, max width 480 px.
- Top: small "SKI DUBAI" label in `muted` tracked caps (the logo replaces it later).
- Title **"Santa's Grotto"** in Caveat Brush, `grotto-red`, with Santa and holly PNGs either side.
- One-line helper: "Type the child's name for Santa's screen."
- **Input:** "Child's name", centred text, 22 px bold, autofocus, `maxLength=24`, `autocapitalize="words"`, `autocomplete="off"`, `enterKeyHint="send"`.
- **Button:** "Add name", red pill, full width. Pressing Enter also submits.
- On submit:
  - trim the name and collapse spaces; reject empty input
  - disable the button while sending
  - success → green toast "✓ Alexia is on Santa's screen" for 2 s, clear the input, refocus it
  - failure → red toast "Couldn't send. Check Wi-Fi and try again." Keep the typed name in the box.
- **Today list** under the form (newest first):
  - each row shows the name; the current one gets a red "On screen" tag
  - row actions: **Show again** (puts that name back on the TV) and **Remove** (asks to confirm)
- Small connection dot in the corner: green "Live", amber "Reconnecting…".
- **Multiple names** like "Aisha & Omar" are allowed in one entry.

### 5.2 `/display` (TV)
- Full-viewport 16:9 layout, `snow` background with a very soft bottom gradient to `marshmallow`.
- Top edge: a **string of fairy lights** (inline SVG, bulbs alternating `fairy` and `grotto-red`, gentle twinkle).
- Centre stack:
  - "WELCOME TO SANTA'S GROTTO": Rubik 700, tracked caps, `holly`
  - **the child's name**: Caveat Brush, `grotto-red`, as large as fits (auto-shrink to one line, max about 18vw)
  - a short `fairy` underline bar
- Holly PNG bottom-left, Santa PNG top-right.
- Light snowfall on a `<canvas>`, low opacity, low CPU (≤ 60 flakes, `requestAnimationFrame`).
- **Name change:** fade out (200 ms), swap the text, fade and slide in (400 ms).
- **No name yet today:** show "Santa is getting ready…" in Caveat Brush, `muted`.
- **No cursor, no scrollbars, no text selection.** Add a hidden "tap 5× in the top-left corner" gesture that opens a fullscreen toggle.
- Don't show the time on the sign.

### 5.3 `/admin`
- Protected by an **admin PIN** (env `ADMIN_PIN`), stored in an httpOnly cookie for 12 h after entry.
- Sections:
  1. **Pending devices:** code, device label, "Approve as iPad" / "Approve as TV" / "Reject".
  2. **Approved devices:** label, role, last seen, "Remove" (works instantly).
  3. **Today:** list of names, "Clear today" (asks to confirm).
- Plain and functional, same brand tokens.

### 5.4 `/pair`
- Generates a device id plus a 6-character code like `K7-4Q2` (no ambiguous characters: no 0/O/1/I).
- Shows: "Ask the admin to approve this code" with the code in large Rubik 700.
- Polls `/api/devices/status` every 3 s. Once approved, redirects to `/entry` or `/display` based on role.

---

## 6. Data layer: `src/lib/store/`

```
src/lib/store/
  types.ts        // shared types
  index.ts        // exports `store`, chosen by env STORE_DRIVER=memory|supabase
  memory.ts       // Phase A: in-process Map + JSON file at .data/store.json (gitignored)
  supabase.ts     // Phase B: same interface, Supabase server client
```

### `types.ts`
```ts
export type DeviceRole = "entry" | "display";
export type DeviceStatus = "pending" | "approved" | "rejected";

export interface Device {
  id: string;            // uuid
  code: string;          // pairing code, e.g. "K74Q2"
  label: string | null;  // e.g. "iPad 1", "Grotto TV"
  role: DeviceRole | null;
  status: DeviceStatus;
  tokenHash: string | null; // sha256 of the device secret
  lastSeenAt: string | null;
  createdAt: string;
}

export interface Visit {
  id: string;           // uuid
  name: string;         // child's name(s), max 24 chars
  createdAt: string;    // ISO
  shownAt: string;      // ISO; the "current" visit = max(shownAt) today
  day: string;          // 'YYYY-MM-DD' in Asia/Dubai
  deleted: boolean;
}
```

### Store interface (both drivers implement it exactly)
```ts
export interface Store {
  // visits
  addVisit(name: string): Promise<Visit>;
  listToday(): Promise<Visit[]>;           // newest first, not deleted
  getCurrent(): Promise<Visit | null>;     // today's max(shownAt), not deleted
  showAgain(id: string): Promise<Visit>;   // sets shownAt = now
  removeVisit(id: string): Promise<void>;  // soft delete
  clearToday(): Promise<void>;
  // devices
  createPendingDevice(): Promise<{ device: Device; secret: string }>;
  getDeviceBySecret(secret: string): Promise<Device | null>;
  listDevices(): Promise<Device[]>;
  approveDevice(id: string, role: DeviceRole, label: string): Promise<void>;
  rejectOrRemoveDevice(id: string): Promise<void>;
  touchDevice(id: string): Promise<void>;
}
```

"Today" is always computed in the **Asia/Dubai** time zone.

---

## 7. API routes (`src/app/api/...`)

All routes:
- `export const dynamic = "force-dynamic"` and send `Cache-Control: no-store`.
- **Always return JSON**, including errors: `{ ok: false, error: "message" }` with a proper status code. Never return HTML.
- Validate input (name: 1–24 chars after trimming; strip control characters).

| Method + path | Who | Does |
|---|---|---|
| `POST /api/devices/register` | unpaired device | creates a pending device; sets httpOnly cookie `grotto_device` (secret, 1 year) |
| `GET /api/devices/status` | any device | `{ status, role }` for the cookie's device |
| `GET /api/visits/current` | approved **display** | `{ ok, current: { id, name, shownAt } \| null, serverTime }` |
| `GET /api/visits/today` | approved **entry** | `{ ok, visits: Visit[] }` |
| `POST /api/visits` | approved **entry** | body `{ name }` → creates the visit (it becomes current) |
| `POST /api/visits/:id/show` | approved **entry** | show again |
| `DELETE /api/visits/:id` | approved **entry** | remove |
| `POST /api/admin/login` | admin | body `{ pin }` → sets the admin cookie |
| `GET /api/admin/devices` | admin | list devices |
| `POST /api/admin/devices/:id/approve` | admin | body `{ role, label }` |
| `DELETE /api/admin/devices/:id` | admin | reject/remove |
| `POST /api/admin/clear-today` | admin | clear today |

### Device auth helper (`src/lib/auth.ts`)
- Reads the `grotto_device` cookie, hashes it with sha256, and looks up the device.
- `requireDevice(role)` returns the device or a **401 JSON** response.
- Calls `touchDevice` at most once a minute.

### Middleware (`src/middleware.ts`)
- `/entry` and `/display` without a device cookie → redirect to `/pair`.
- The real approval check happens in the API (middleware only does fast redirects).
- `/admin` pages without the admin cookie → show the PIN form.

---

## 8. How the TV stays reliable (the most important part)

The TV uses **short polling**: `GET /api/visits/current` every **2 seconds**.
This is deliberate: on mall Wi-Fi it's more robust than websockets, still feels instant, and the server stays the single source of truth.

Implement it as a `useCurrentVisit()` hook:

1. `fetch` with `cache: "no-store"` and an **AbortController timeout of 5 s**.
2. Check `res.ok` **and** that the content type is JSON **before** calling `res.json()`. Wrap everything in try/catch.
3. On success, update the state and save the last good value to `localStorage` (inside try/catch).
4. On failure:
   - **keep showing the last good name**
   - back off: 2 s → 4 s → 8 s, max 15 s
   - show a tiny amber dot in a corner (staff-visible, not kid-visible)
5. On first load, if the network fails, show the `localStorage` value; if there's none, show "Santa is getting ready…".
6. **Never** show a spinner on the TV, and never a blank screen.
7. On a 401 (device removed), redirect to `/pair`.
8. Reload the page automatically once a day at 05:00 Dubai time to clear any memory leaks.

The iPad `/entry` uses the same JSON-safe fetch wrapper (`src/lib/fetchJson.ts`). Write this wrapper once and use it everywhere.

---

## 9. Supabase: Phase B (tomorrow, run in the SQL editor)

```sql
create extension if not exists pgcrypto;

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label text,
  role text check (role in ('entry','display')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  token_hash text unique,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 24),
  day date not null default (now() at time zone 'Asia/Dubai')::date,
  created_at timestamptz not null default now(),
  shown_at timestamptz not null default now(),
  deleted boolean not null default false
);
create index visits_day_shown_idx on public.visits (day, shown_at desc) where deleted = false;

-- Lock everything down: no browser access at all.
alter table public.devices enable row level security;
alter table public.visits  enable row level security;
-- (No policies on purpose: only the server, using the service role key, can read or write.)
```

- `supabase.ts` uses `@supabase/supabase-js` with `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, **server-only** (`import "server-only"`).
- The service role key **never** reaches the browser and never gets a `NEXT_PUBLIC_` prefix.
- Switch with `STORE_DRIVER=supabase`.

---

## 10. Environment variables

`.env.local` (gitignored); create `.env.example` with the same keys and empty values:

```
STORE_DRIVER=memory          # memory | supabase
ADMIN_PIN=                   # 6+ digits
SUPABASE_URL=                # Phase B
SUPABASE_SERVICE_ROLE_KEY=   # Phase B, server only
DEV_AUTO_APPROVE=false       # true = skip pairing locally (never in production)
```

---

## 11. Optional later: Christmas email (Phase D, only after Ski Dubai's legal/marketing approve)

Don't build this now. Leave room for it:
- A separate table `guardian_contacts (visit_id, email, consent_at)`. It is **never** returned by any display or entry API.
- Collection is likely via a **QR code** that parents scan, with a consent checkbox. It stays optional and fast for staff.
- Sending: an email service (e.g. Resend) triggered by a Vercel cron on 25 Dec. Delete all contacts in January.

---

## 12. Folder structure (target)

```
src/
  app/
    layout.tsx            // fonts, globals
    page.tsx              // redirect logic
    entry/page.tsx
    display/page.tsx
    admin/page.tsx
    pair/page.tsx
    api/...               // routes from §7
  components/
    FairyLights.tsx
    Snowfall.tsx
    NameSign.tsx          // auto-fit name + transition
    Toast.tsx
    StatusDot.tsx
    BrandImage.tsx        // Santa/holly with placeholder fallback
  hooks/
    useCurrentVisit.ts
    useTodayVisits.ts
  lib/
    store/{types,index,memory,supabase}.ts
    auth.ts
    fetchJson.ts
    time.ts               // Asia/Dubai "today"
    validate.ts
  middleware.ts
public/img/               // santa.png, holly.png, logo.svg (HIRWA provides)
```

---

## 13. Definition of done for Phase A (test every item)

- [ ] `npm run build` passes with no type errors.
- [ ] A new browser lands on `/pair` and shows a code. Approving it in `/admin` sends it to the right screen.
- [ ] Removing a device in `/admin` kicks it back to `/pair` within 5 s.
- [ ] Adding a name on `/entry` appears on `/display` within ~2 s.
- [ ] "Show again" puts an older name back on the TV. "Remove" on the current name shows the previous one.
- [ ] **Stop the dev server** while `/display` is open: the TV keeps the last name, the amber dot appears, and there's no spinner and no crash. Restart: it recovers by itself.
- [ ] Make the API return a 500 or HTML: the TV and iPad handle it without crashing.
- [ ] A very long name auto-shrinks on the TV and stays on one line.
- [ ] The TV looks right at 1920×1080 and 3840×2160. The iPad looks right at 820×1180 portrait.
- [ ] Without the brand PNGs, neat placeholders show (no broken-image icons).
- [ ] No secrets in client bundles (search the `.next` output for `SERVICE_ROLE`).

---

## 14. Working rules for the agent

1. Work in the order **§3 → §4 → §6 (memory) → §7 → §8 → §5 screens → §13 tests**.
2. After each step: say what you did in 1–2 lines, what to run, and what HIRWA should see.
3. Small commits with clear messages (git init now, push to GitHub tomorrow).
4. Ask before installing anything not listed in §2, or before deleting files.
5. If something in this guide is unclear or seems wrong, **stop and ask** rather than guess.
6. Keep the UI **clean and minimal**: when in doubt, remove rather than add.
