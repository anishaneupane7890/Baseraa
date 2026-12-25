import type { AreaUnit, Property, RentInterval } from "./types";

export function formatMoney(
  amount: string | number | null | undefined,
  currencyCode = "NPR",
  options?: { maximumFractionDigits?: number },
): string {
  if (amount === null || amount === undefined || amount === "") return "—";
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(num)) return String(amount);
  const code = (currencyCode || "NPR").toUpperCase();
  const maxFrac =
    options?.maximumFractionDigits ?? (Number.isInteger(num) ? 0 : 2);
  try {
    return new Intl.NumberFormat(code === "NPR" || code === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: maxFrac,
      minimumFractionDigits: maxFrac === 0 ? 0 : Math.min(2, maxFrac),
    }).format(num);
  } catch {
    return `${code} ${num.toLocaleString("en-US", { maximumFractionDigits: maxFrac })}`;
  }
}

export function formatCompactPrice(
  amount: string | number,
  currencyCode = "NPR",
  rentInterval?: RentInterval | null,
): string {
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(num)) return `${currencyCode} ${amount}`;
  const code = (currencyCode || "NPR").toUpperCase();
  let core: string;
  if (code === "NPR" || code === "INR") {
    if (num >= 10_000_000) core = `${code} ${(num / 10_000_000).toFixed(2).replace(/\.?0+$/, "")} Cr`;
    else if (num >= 100_000) core = `${code} ${(num / 100_000).toFixed(1).replace(/\.0$/, "")} L`;
    else core = `${code} ${Math.round(num).toLocaleString("en-IN")}`;
  } else {
    if (num >= 1_000_000) core = `$${(num / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
    else if (num >= 1_000) core = `$${(num / 1_000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
    else core = `$${num.toFixed(0)}`;
  }
  if (!rentInterval) return core;
  return `${core}/${rentInterval === "monthly" ? "mo" : "yr"}`;
}

export function formatArea(property: Pick<Property, "category" | "builtAreaSqft" | "plotAreaValue" | "plotAreaUnit" | "plotAreaSqft">): string {
  if (property.category === "land") {
    if (property.plotAreaValue && property.plotAreaUnit) {
      const unitLabel: Record<AreaUnit, string> = {
        sqft: "sqft",
        acres: "acres",
        ropani: "ropani",
        aana: "aana",
        dhur: "dhur",
      };
      return `${stripTrailingZeros(property.plotAreaValue)} ${unitLabel[property.plotAreaUnit]}`;
    }
    if (property.plotAreaSqft) {
      return `${Number(property.plotAreaSqft).toLocaleString("en-US")} sqft`;
    }
    return "Plot";
  }
  if (property.builtAreaSqft) {
    return `${Number(property.builtAreaSqft).toLocaleString("en-US")} sqft`;
  }
  return "—";
}

export function stripTrailingZeros(value: string): string {
  if (!value.includes(".")) return value;
  return value.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "");
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCountdown(deadlineIso: string | null | undefined): {
  label: string;
  isExpired: boolean;
  isUrgent: boolean;
} {
  if (!deadlineIso) return { label: "—", isExpired: false, isUrgent: false };
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  if (diffMs <= 0) return { label: "Expired", isExpired: true, isUrgent: true };
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) {
    return {
      label: `${days}d ${hours}h left`,
      isExpired: false,
      isUrgent: days < 2,
    };
  }
  return {
    label: `${hours}h ${minutes}m left`,
    isExpired: false,
    isUrgent: true,
  };
}

export function humanizeEnum(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatLocation(
  item: Pick<Property, "locality" | "city" | "region">,
): string {
  return [item.locality, item.city].filter(Boolean).join(", ");
}

export function formatTimeSlot(start: string, end: string): string {
  return `${start.slice(0, 5)} – ${end.slice(0, 5)}`;
}

export function sanitizeImageUrl(url: string | null | undefined, fallback: string): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  ) {
    return trimmed;
  }
  return fallback;
}

export function sanitizeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

export function isValidMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val === undefined || val === null || val === "") continue;
    qs.set(key, String(val));
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export function toNumeric2Decimal(input: string | number): string {
  const raw = typeof input === "string" ? input.trim().replace(/,/g, "") : input;
  const num = Number(raw);
  if (raw === "" || !Number.isFinite(num) || num < 0) return "0.00";
  return num.toFixed(2);
}

export const MAX_NUMERIC_15_2 = 9_999_999_999_999.99;
export const MAX_SMALLINT = 32_767;

export function parseNonNegativeNumber(input: string, max?: number): number | null {
  const raw = input.trim();
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  if (max !== undefined && num > max) return null;
  return num;
}

export function parseNonNegativeInteger(input: string, max?: number): number | null {
  const raw = input.trim();
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num < 0) return null;
  if (max !== undefined && num > max) return null;
  return num;
}

export function getLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidLatitude(val: string | number): boolean {
  const raw = String(val).trim();
  if (!raw) return false;
  const num = Number(raw);
  return Number.isFinite(num) && num >= -90 && num <= 90;
}

export function isValidLongitude(val: string | number): boolean {
  const raw = String(val).trim();
  if (!raw) return false;
  const num = Number(raw);
  return Number.isFinite(num) && num >= -180 && num <= 180;
}

export function getInitials(fullName: string | null | undefined): string {
  if (!fullName) return "BS";
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
