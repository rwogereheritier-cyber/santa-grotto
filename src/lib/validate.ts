// Shared by client and server so the iPad and the API agree on the rules.
// Name rules for visit groups live in ./names.ts.

export function cleanLabel(input: unknown, fallback: string): string {
  if (typeof input !== "string") return fallback;
  const label = input.replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim().slice(0, 30);
  return label || fallback;
}

export function isRole(value: unknown): value is "entry" | "display" {
  return value === "entry" || value === "display";
}
