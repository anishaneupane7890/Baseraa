import type { UserRole } from "../../db/typebox";

export function generateOpaqueToken(byteLength = 32): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  return Buffer.from(bytes).toString("base64url");
}

export function sha256Hex(value: string): string {
  return new Bun.CryptoHasher("sha256").update(value).digest("hex");
}

function randomDigits(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = "";
  for (let i = 0; i < length; i++) {
    out += (bytes[i]! % 10).toString();
  }
  return out;
}

export function generateAccountCode(role: UserRole): string {
  const prefix = role === "admin" ? "BSR-ADM" : "BSR-ACC";
  return `${prefix}-${randomDigits(6)}`;
}

export function generateListingCode(): string {
  return `BSR-LST-${randomDigits(6)}`;
}

export function generateBookingReference(): string {
  return `BSR-TXN-${randomDigits(6)}`;
}

export function slugify(input: string, maxLength = 140): string {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const safe = base.length > 0 ? base : "item";
  return safe.slice(0, maxLength).replace(/-+$/g, "") || "item";
}

export function appendSlugSuffix(baseSlug: string, maxTotalLength = 160): string {
  const suffix = `-${randomDigits(4)}`;
  const trimmed = baseSlug
    .slice(0, Math.max(1, maxTotalLength - suffix.length))
    .replace(/-+$/g, "");
  return `${trimmed || "item"}${suffix}`;
}
