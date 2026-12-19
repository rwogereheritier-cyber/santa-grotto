import { createHash, randomBytes, randomInt } from "node:crypto";

// No ambiguous characters: no 0/O, no 1/I.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** 5 random characters, stored as "K74Q2" and shown as "K7-4Q2". */
export function generatePairingCode(): string {
  let code = "";
  for (let i = 0; i < 5; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

export function formatPairingCode(code: string): string {
  return code.length === 5 ? `${code.slice(0, 2)}-${code.slice(2)}` : code;
}

export function generateDeviceSecret(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}
