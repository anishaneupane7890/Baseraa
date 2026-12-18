import { t, type Static, type TSchema } from "elysia";
import { TimestampSchema, UuidSchema, varcharSchema } from "../../db/typebox";

export const apiErrorCodeValues = [
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "VALIDATION_ERROR",
  "PRECONDITION_FAILED",
  "EXPIRED",
  "PARSE_ERROR",
  "INTERNAL_ERROR",
] as const;

export const ApiErrorCodeSchema = t.UnionEnum(apiErrorCodeValues, {
  default: undefined,
});
export type ApiErrorCode = Static<typeof ApiErrorCodeSchema>;

export const ApiErrorResponseSchema = t.Object({
  error: t.Object({
    code: ApiErrorCodeSchema,
    message: t.String(),
    details: t.Optional(t.Record(t.String(), t.Unknown())),
  }),
});
export type ApiErrorResponse = Static<typeof ApiErrorResponseSchema>;

export const StandardErrorResponses = {
  400: ApiErrorResponseSchema,
  401: ApiErrorResponseSchema,
  403: ApiErrorResponseSchema,
  404: ApiErrorResponseSchema,
  409: ApiErrorResponseSchema,
  410: ApiErrorResponseSchema,
  412: ApiErrorResponseSchema,
  422: ApiErrorResponseSchema,
  500: ApiErrorResponseSchema,
} as const;

export const PaginatedResponseSchema = <T extends TSchema>(itemSchema: T) =>
  t.Object({
    items: t.Array(itemSchema),
    total: t.Integer({ minimum: 0 }),
    page: t.Integer({ minimum: 1 }),
    pageSize: t.Integer({ minimum: 1 }),
    totalPages: t.Integer({ minimum: 0 }),
  });

export const Money2DecimalStringSchema = t.String({
  pattern: "^\\d+\\.\\d{2}$",
});

export const IdParamSchema = t.Object({
  id: UuidSchema,
});
export type IdParam = Static<typeof IdParamSchema>;

export const PropertyIdParamSchema = t.Object({
  propertyId: UuidSchema,
});
export type PropertyIdParam = Static<typeof PropertyIdParamSchema>;

export const PropertyMediaParamsSchema = t.Object({
  propertyId: UuidSchema,
  mediaId: UuidSchema,
});
export type PropertyMediaParams = Static<typeof PropertyMediaParamsSchema>;

export const SlugParamSchema = t.Object({
  slug: varcharSchema(160),
});
export type SlugParam = Static<typeof SlugParamSchema>;

export const IdOrSlugParamSchema = t.Object({
  id: varcharSchema(160),
});
export type IdOrSlugParam = Static<typeof IdOrSlugParamSchema>;

export const HealthResponseSchema = t.Object({
  status: t.Literal("ok"),
  service: t.Literal("baseraa-backend"),
  timestamp: TimestampSchema,
});
export type HealthResponse = Static<typeof HealthResponseSchema>;

export const DeletedOnlyResponseSchema = t.Object({
  deleted: t.Literal(true),
});
export type DeletedOnlyResponse = Static<typeof DeletedOnlyResponseSchema>;

export const SoftDeleteResponseSchema = t.Object({
  deleted: t.Literal(true),
  deletedAt: TimestampSchema,
});
export type SoftDeleteResponse = Static<typeof SoftDeleteResponseSchema>;
