import type { Static, TSchema } from "elysia";
import { TypeCompiler } from "elysia/type-system";
import { Errors } from "./errors";

const compilerCache = new WeakMap<
  TSchema,
  ReturnType<typeof TypeCompiler.Compile>
>();

/**
 * Validates input against an Elysia TypeBox schema at the service boundary,
 * throwing a structured `ServiceError("VALIDATION_ERROR")` on failure.
 */
export function validateSchema<T extends TSchema>(
  schema: T,
  input: unknown,
): Static<T> {
  let compiled = compilerCache.get(schema);
  if (!compiled) {
    compiled = TypeCompiler.Compile(schema);
    compilerCache.set(schema, compiled);
  }
  if (!compiled.Check(input)) {
    const issues = [...compiled.Errors(input)].slice(0, 10).map((err) => ({
      path: err.path || "/",
      message: err.message,
    }));
    throw Errors.validation(
      issues[0]?.message
        ? `Invalid input at ${issues[0].path}: ${issues[0].message}`
        : "Input validation failed",
      { issues },
    );
  }
  return input as Static<T>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}
