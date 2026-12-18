import type { AreaUnit } from "../../db/typebox";
import { Errors } from "./errors";

const DECIMAL_PATTERN = /^-?\d+(?:\.\d+)?$/;

/**
 * Parses a decimal string (e.g. "42500000.50") into exact minor units (2 decimal places)
 * using BigInt to prevent IEEE-754 floating-point drift on monetary amounts.
 */
export function parseMoneyToMinor(value: string, fieldName = "amount"): bigint {
  const trimmed = value.trim();
  if (!DECIMAL_PATTERN.test(trimmed)) {
    throw Errors.validation(`Invalid monetary value for ${fieldName}`, {
      field: fieldName,
      value,
    });
  }
  const negative = trimmed.startsWith("-");
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  const [wholePart = "0", fracPart = ""] = unsigned.split(".");
  if (fracPart.length > 2) {
    throw Errors.validation(
      `${fieldName} cannot have more than 2 decimal places`,
      { field: fieldName, value },
    );
  }
  const minor =
    BigInt(wholePart) * 100n + BigInt(fracPart.padEnd(2, "0"));
  return negative ? -minor : minor;
}

export function formatMinorToMoney(minor: bigint): string {
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${whole.toString()}.${frac}`;
}

export function addMoney(a: string, b: string): string {
  return formatMinorToMoney(parseMoneyToMinor(a) + parseMoneyToMinor(b));
}

export function subtractMoney(a: string, b: string): string {
  return formatMinorToMoney(parseMoneyToMinor(a) - parseMoneyToMinor(b));
}

export function compareMoney(a: string, b: string): -1 | 0 | 1 {
  const diff = parseMoneyToMinor(a) - parseMoneyToMinor(b);
  if (diff < 0n) return -1;
  if (diff > 0n) return 1;
  return 0;
}

export const AREA_UNIT_SQFT_FACTORS: Record<AreaUnit, number> = {
  sqft: 1,
  aana: 342.25,
  ropani: 5476,
  dhur: 182.25,
  acres: 43560,
};

/**
 * Converts a plot area measurement into normalized square feet (numeric(14,2) string).
 */
export function computePlotAreaSqft(value: string, unit: AreaUnit): string {
  const numericVal = Number(value);
  if (!Number.isFinite(numericVal) || numericVal <= 0) {
    throw Errors.validation("Plot area value must be positive", {
      value,
      unit,
    });
  }
  const sqft = numericVal * AREA_UNIT_SQFT_FACTORS[unit];
  if (!Number.isFinite(sqft) || sqft <= 0) {
    throw Errors.validation("Computed plot area in sq ft is invalid");
  }
  return sqft.toFixed(2);
}

/**
 * Builds a WhatsApp click-to-chat URL (`https://wa.me/<digits>`) from an E.164 phone number.
 */
export function buildWhatsappDirectUrl(
  e164Phone: string,
  context?: { listingCode: string; title: string },
): string {
  const digits = e164Phone.replace(/[^\d]/g, "");
  if (!digits) {
    throw Errors.validation("Invalid WhatsApp number");
  }
  const base = `https://wa.me/${digits}`;
  if (!context) return base;
  const text = encodeURIComponent(
    `Hello, I am inquiring about Baseraa listing ${context.listingCode} (${context.title}).`,
  );
  return `${base}?text=${text}`;
}
