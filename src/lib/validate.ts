// Shared by client and server so the iPad and the API agree on the rules.

export const NAME_MAX = 24;

/**
 * Clean a child's name: strip control characters, collapse spaces, trim.
 * Returns null if the result is empty or longer than NAME_MAX characters.
 */
export function cleanName(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const name = input
    .replace(/\p{Cc}/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const length = [...name].length;
  if (length < 1 || length > NAME_MAX) return null;
  return name;
}

export function cleanLabel(input: unknown, fallback: string): string {
  if (typeof input !== "string") return fallback;
  const label = input.replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim().slice(0, 30);
  return label || fallback;
}

export function isRole(value: unknown): value is "entry" | "display" {
  return value === "entry" || value === "display";
}
