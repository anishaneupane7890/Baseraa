export type ServiceErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "PRECONDITION_FAILED"
  | "EXPIRED";

const STATUS_BY_CODE: Record<ServiceErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION_ERROR: 422,
  PRECONDITION_FAILED: 412,
  EXPIRED: 410,
};

/**
 * Typed domain error thrown by Baseraa services so HTTP or RPC layers can map
 * error codes consistently without parsing free-form error strings.
 */
export class ServiceError extends Error {
  readonly code: ServiceErrorCode;
  readonly httpStatus: number;
  readonly details?: Record<string, unknown>;

  constructor(
    code: ServiceErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ServiceError";
    this.code = code;
    this.httpStatus = STATUS_BY_CODE[code];
    this.details = details;
  }
}

export const Errors = {
  unauthorized: (message = "Authentication required", details?: Record<string, unknown>) =>
    new ServiceError("UNAUTHORIZED", message, details),
  forbidden: (message = "You do not have permission to perform this action", details?: Record<string, unknown>) =>
    new ServiceError("FORBIDDEN", message, details),
  notFound: (message = "Requested resource was not found", details?: Record<string, unknown>) =>
    new ServiceError("NOT_FOUND", message, details),
  conflict: (message = "Resource state conflict", details?: Record<string, unknown>) =>
    new ServiceError("CONFLICT", message, details),
  validation: (message = "Validation failed", details?: Record<string, unknown>) =>
    new ServiceError("VALIDATION_ERROR", message, details),
  precondition: (message = "Precondition failed", details?: Record<string, unknown>) =>
    new ServiceError("PRECONDITION_FAILED", message, details),
  expired: (message = "Resource or deadline has expired", details?: Record<string, unknown>) =>
    new ServiceError("EXPIRED", message, details),
} as const;

export function isPgErrorCode(error: unknown, code: string): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: unknown; cause?: unknown };
  if (record.code === code) return true;
  if (record.cause && typeof record.cause === "object") {
    return (record.cause as { code?: unknown }).code === code;
  }
  return false;
}

export function getPgConstraintName(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const record = error as { constraint?: unknown; constraint_name?: unknown; cause?: unknown };
  if (typeof record.constraint === "string") return record.constraint;
  if (typeof record.constraint_name === "string") return record.constraint_name;
  if (record.cause && typeof record.cause === "object") {
    return getPgConstraintName(record.cause);
  }
  return undefined;
}
