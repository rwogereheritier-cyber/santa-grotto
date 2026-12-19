import "server-only";
import { memoryStore } from "./memory";
import { supabaseStore } from "./supabase";
import type { Store } from "./types";

export * from "./types";

const driver = process.env.STORE_DRIVER ?? "memory";

/** The one way pages and API routes reach data. Chosen by STORE_DRIVER. */
export const store: Store = driver === "supabase" ? supabaseStore : memoryStore;
