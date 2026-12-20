import "server-only";
import { memoryStore } from "./memory";
import { neonStore } from "./neon";
import type { Store } from "./types";

export * from "./types";

const DRIVERS = { memory: memoryStore, neon: neonStore } satisfies Record<string, Store>;

function pickStore(): Store {
  const driver = (process.env.STORE_DRIVER ?? "memory").trim();
  if (!(driver in DRIVERS)) {
    // Fail loudly: a typo here must never silently fall back to another store.
    throw new Error(
      `Unknown STORE_DRIVER "${driver}". Use one of: ${Object.keys(DRIVERS).join(", ")}.`,
    );
  }
  return DRIVERS[driver as keyof typeof DRIVERS];
}

/** The one way pages and API routes reach data. Chosen by STORE_DRIVER. */
export const store: Store = pickStore();
