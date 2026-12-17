import { t, type Static, type TSchema } from "elysia";

export const UuidSchema = t.String({ format: "uuid" });

export const TimestampSchema = t.Date();
export const NullableTimestampSchema = t.Nullable(TimestampSchema);

export const CurrencyCodeSchema = t.String({
  minLength: 3,
  maxLength: 3,
  pattern: "^[A-Z]{3}$",
});

export const EmailSchema = t.String({
  format: "email",
  maxLength: 255,
});

export const LowercaseEmailSchema = t.String({
  format: "email",
  maxLength: 255,
  pattern: "^[^A-Z]+$",
});

export const Sha256HashSchema = t.String({
  minLength: 64,
  maxLength: 64,
});

export const DateStringSchema = t.String({
  format: "date",
  pattern:
    "^(?:\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|02-(?:0[1-9]|1\\d|2[0-8]))|(?:\\d\\d(?:0[48]|[2468][048]|[13579][26])|(?:[02468][048]|[13579][26])00)-02-29)$",
});

export const TimeStringSchema = t.String({
  pattern: "^([01]\\d|2[0-3]):[0-5]\\d(:[0-5]\\d(\\.\\d+)?)?$",
});

export const IpAddressSchema = t.Union([
  t.String({ format: "ipv4" }),
  t.String({ format: "ipv6" }),
]);

export const UrlReferenceSchema = t.String({
  format: "uri-reference",
  minLength: 1,
});

export const NonEmptyTextSchema = t.String({ minLength: 1 });

export const varcharSchema = (maxLength: number, minLength = 1) =>
  t.String({ minLength, maxLength });

export const smallintSchema = (options?: {
  minimum?: number;
  maximum?: number;
}) =>
  t.Integer({
    minimum: options?.minimum ?? -32768,
    maximum: options?.maximum ?? 32767,
  });

export const integerSchema = (options?: {
  minimum?: number;
  maximum?: number;
}) =>
  t.Integer({
    minimum: options?.minimum ?? -2147483648,
    maximum: options?.maximum ?? 2147483647,
  });

export const numericStringSchema = (
  precision: number,
  scale: number,
  options?: { allowNegative?: boolean; positive?: boolean },
) => {
  const integerDigits = precision - scale;
  if (integerDigits < 1 || scale < 0) {
    throw new RangeError(
      `Invalid numeric(${precision}, ${scale}) specification`,
    );
  }
  if (options?.allowNegative && options?.positive) {
    throw new RangeError(
      "numericStringSchema options allowNegative and positive are mutually exclusive",
    );
  }
  const positiveLookahead = options?.positive ? "(?=.*[1-9])" : "";
  const sign = options?.allowNegative ? "-?" : "";
  const fractional = scale > 0 ? `(\\.\\d{1,${scale}})?` : "";
  return t.String({
    pattern: `^${positiveLookahead}${sign}\\d{1,${integerDigits}}${fractional}$`,
  });
};

export const LatitudeSchema = t.String({
  pattern: "^-?(?:90(?:\\.0{1,6})?|[1-8]?\\d(?:\\.\\d{1,6})?)$",
});

export const LongitudeSchema = t.String({
  pattern: "^-?(?:180(?:\\.0{1,6})?|(?:1[0-7]\\d|[1-9]?\\d)(?:\\.\\d{1,6})?)$",
});

export const PercentageRateSchema = t.String({
  pattern: "^(?:100(?:\\.0{1,2})?|[1-9]?\\d(?:\\.\\d{1,2})?)$",
});

export function makeInsertSchema<
  T extends TSchema & { properties: Record<string, TSchema> },
  const K extends (keyof T["properties"] & string)[],
>(selectSchema: T, optionalKeys: readonly [...K]) {
  return t.Composite([
    t.Omit(selectSchema, optionalKeys),
    t.Partial(t.Pick(selectSchema, optionalKeys)),
  ]);
}

export function makeUpdateSchema<
  T extends TSchema & { properties: Record<string, TSchema> },
  const K extends (keyof T["properties"] & string)[],
>(
  selectSchema: T,
  omitKeys: readonly [...K],
  options?: Parameters<typeof t.Partial>[1],
) {
  return t.Partial(t.Omit(selectSchema, omitKeys), options);
}

export type { Static };
