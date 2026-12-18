import { Elysia, type ValidationError } from "elysia";
import { ServiceError } from "../../services/shared";
import type { ApiErrorResponse } from "../schemas";

function formatValidationError(error: ValidationError): {
  status: number;
  body: ApiErrorResponse;
} {
  // Never mask server response-schema mismatches as client 422 errors
  if (error.type === "response") {
    return {
      status: 500,
      body: {
        error: {
          code: "INTERNAL_ERROR",
          message: "Response payload failed schema validation",
        },
      },
    };
  }

  const issues = error.all.slice(0, 10).map((issue) => ({
    path: issue.path || "/",
    message: issue.summary ?? issue.message,
  }));

  const firstValErr = error.valueError as
    | (NonNullable<ValidationError["valueError"]> & { summary?: string })
    | undefined;

  const firstSummary =
    firstValErr?.summary ??
    firstValErr?.message ??
    issues[0]?.message ??
    "Input validation failed";

  const firstPath = firstValErr?.path || issues[0]?.path;
  const message =
    firstPath && firstPath !== "/"
      ? `Invalid ${error.type} at ${firstPath}: ${firstSummary}`
      : firstSummary;

  return {
    status: 422,
    body: {
      error: {
        code: "VALIDATION_ERROR",
        message,
        details: {
          on: error.type,
          issues,
        },
      },
    },
  };
}

export function createErrorPlugin() {
  return new Elysia({ name: "baseraa.errors" }).onError(
    { as: "global" },
    ({ code, error, set }): ApiErrorResponse => {
      if (error instanceof ServiceError) {
        set.status = error.httpStatus;
        return {
          error: {
            code: error.code,
            message: error.message,
            ...(error.details ? { details: error.details } : {}),
          },
        };
      }

      if (code === "VALIDATION") {
        const formatted = formatValidationError(error as ValidationError);
        set.status = formatted.status;
        return formatted.body;
      }

      if (code === "PARSE") {
        set.status = 400;
        return {
          error: {
            code: "PARSE_ERROR",
            message: "Malformed request payload",
          },
        };
      }

      if (code === "NOT_FOUND") {
        set.status = 404;
        return {
          error: {
            code: "NOT_FOUND",
            message: "Requested endpoint was not found",
          },
        };
      }

      set.status = 500;
      return {
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected server error occurred",
        },
      };
    },
  );
}
