// Groups of names: shared by the iPad, the API and the TV so all three agree.
// Safe to import from both server and client code.

export const NAME_MAX = 18; // characters per person
export const GROUP_MAX = 6; // people per visit
const LEGACY_MAX = 24; // the old visits.name column

/** Strip control characters, collapse spaces, trim. */
export function tidyName(input: string): string {
  return input
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type CleanNamesResult = { ok: true; names: string[] } | { ok: false; error: string };

/** Validate a group: empty rows are dropped; 1–6 names of 1–18 characters each. */
export function cleanNames(input: unknown): CleanNamesResult {
  if (!Array.isArray(input)) return { ok: false, error: "Send names as a list." };
  const names = input
    .filter((n): n is string => typeof n === "string")
    .map(tidyName)
    .filter(Boolean);
  if (names.length === 0) return { ok: false, error: "Type at least one name." };
  if (names.length > GROUP_MAX) return { ok: false, error: `At most ${GROUP_MAX} names at a time.` };
  if (names.some((n) => [...n].length > NAME_MAX)) {
    return { ok: false, error: `Each name can be up to ${NAME_MAX} characters.` };
  }
  return { ok: true, names };
}

/** "A", "A & B", "A, B & C". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

/** The joined names, cut to fit the legacy 24-character `name` column. */
export function legacyName(names: string[]): string {
  const full = joinNames(names);
  const chars = [...full];
  return chars.length <= LEGACY_MAX ? full : `${chars.slice(0, LEGACY_MAX - 1).join("").trimEnd()}…`;
}

/**
 * How the welcome sign breaks a group into lines:
 * 1–2 names → one line ("A & B"); 3–4 → two lines ("A, B," / "C & D" or "& C");
 * 5–6 → three lines of pairs, the last line using "&".
 */
export function signLines(names: string[]): string[] {
  const n = names.length;
  if (n <= 2) return [joinNames(names)];
  const pairs: string[][] = [];
  for (let i = 0; i < n; i += 2) pairs.push(names.slice(i, i + 2));
  return pairs.map((pair, i) => {
    const last = i === pairs.length - 1;
    if (!last) return `${pair.join(", ")},`;
    return pair.length === 2 ? `${pair[0]} & ${pair[1]}` : `& ${pair[0]}`;
  });
}
