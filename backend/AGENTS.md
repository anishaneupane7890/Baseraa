# basera Backend — Agent Rules

Follow the root [AGENTS.md](../AGENTS.md) plus these backend-specific rules.

## Directory Layout & Path Aliases

- `database/tables/` — Drizzle table definitions, enums, relations (`relations.ts`), barrel (`index.ts`).
- `orm/` — `drizzle-bridge` dialect-agnostic primitives (`core.ts`), DB client (`client.ts`), spatial columns (`geometry-types/`).
- `typebox_schemas/` — TypeBox schemas, utility builders (`utility_types/`), search filters, and Elysia model registry (`elysia_models.ts`).
- `src/features/<feature>/` — Domain `service.ts` + `routes.ts`, plus shared `base_service.ts` and `open_api_helper.ts`.
- `src/auth/`, `src/route-macros/`, `src/error_handler/`, `src/storage/`, `src/index.ts`, `tests/`.

**Path aliases** (`backend/tsconfig.json`):
`@/*` (`src/*`), `@auth/*` (`src/auth/*`), `@error` (`src/error_handler/error_types.ts`), `@orm/*` (`orm/*`), `@tables/*` (`database/tables/*`), `@schemas/*` (`typebox_schemas/*`), `@database/*` (`database/*`), `@email/*` (`email/*`).

---

## Database & `drizzle-bridge` Rules

- **Always** import table/column/index/query helpers (`pgTable`, `text`, `varchar`, `uuid`, `integer`, `json`, `boolean`, `timestamp`, `pgEnum`, `index`, `uniqueIndex`, `primaryKey`, `ilike`, `notIlike`, `arrayContains`, `getBaseColumns`, `getTimeStampColumns`, `AnyColumn`, `AnyTable`) from `@orm/core`.
- **Always** import `db`, `DbTransaction`, `DB` from `@orm/client` and `geometry` from `@orm/geometry-types`.
- **Never** import directly from `drizzle-orm/pg-core` or `drizzle-orm/sqlite-core` (breaks `bun run use:sqlite` / `bun run use:pg`).
- **Always** spread `...getBaseColumns()` as a fresh function call per table — never reuse a shared top-level column object (Drizzle attaches mutable metadata).
- Export `XDbInsert = typeof table.$inferInsert`, `XDbSelect = typeof table.$inferSelect`, and `XDbUpdate = Partial<XDbInsert>` in each table file.
- Register relations in `database/tables/relations.ts` and re-export new table files in `database/tables/index.ts`.
- Coordinates in `geometry("location")` use `[latitude, longitude]` (`LatLng`).
- **Always** import `tstzrange` and `tstzRangeSql` from `@orm/custom-types` for any time range stored in a single table (e.g., appointment slots), with `check(..., tstzRangeSql.validBoundsCheck("<col>"))`.
- **Always** use `timestamp` for all date/datetime columns — never PG-only `date()`.
- **Avoid** PG-only SQL in `check()` constraints (no regex `~` operator, no `IS DISTINCT FROM`) — use dialect-safe core types and SQL so SQLite and PostgreSQL behave identically.
- **Better Auth tables** (`database/tables/auth.ts`) use `...getBaseColumns()` (`uuid` PKs + timestamps) and `uuid` foreign keys.
- **Always** generate migrations via `bun x drizzle-bridge generate` (never `drizzle-kit generate` directly, which breaks cross-dialect migrations).

---

## TypeBox Schemas & Elysia Models (`typebox_schemas/`)

Reference: `typebox_schemas/issue_models.ts`.

- Define schemas with `elysia`'s `t`. Every reusable schema must declare `$id`, `description`, and clear validation `error` messages where appropriate.
- Reuse builders from `typebox_schemas/utility_types` (`Ref`, `optional`, `uuid`, `numericValue`, `booleanIndicator`, `baseInsertSchemaProperties`, `baseSelectSchemaProperties`, `buildUpdateSchema`, `withPagination`, `listOfObject`, `imageInsert`, `multipleImageInsert`, `imageSelect`, `multipleImageSelect`, `latLongSchema`, `multiPointGisSchema`, `userProfileSchema`, `Infer`) and `typebox_schemas/search_filters.ts` (`buildSearchFieldEnum`, `buildOrderByFieldEnum`, `buildSearchFilterSchema`).
- **Critical naming rule for `src/build-types.ts`**: Export TypeScript types in **PascalCase** (`export type Issue = Infer<typeof issueSchema>`) and runtime schemas/constants in **camelCase** (`export const issueSchema = ...`). `build-types.ts` filters global frontend types by PascalCase and **aborts** if any exported type aliases to `any`.
- **`BaseService` model checklist**: Every domain model file backing a `BaseService<TInsert, TUpdate, TSelect, TDetails, TSearchResult, TSearchFilterTSchema, TSearchFilter>` must export:
    - `<domain>InsertSchema` (`$id: "<Domain>InsertBody"`) + `type <Domain>InsertBody`
    - `<domain>UpdateSchema = buildUpdateSchema(...)` (`$id: "<Domain>UpdateBody"`) + `type <Domain>UpdateBody` (define even if updates are disallowed in `updateImpl`)
    - `<domain>Schema` (`$id: "<Domain>"`, spreads `baseSelectSchemaProperties`) + `type <Domain>`
    - `<domain>DetailsSchema` (distinct `t.Object` with `$id: "<Domain>Details"`, never a bare alias to `<domain>Schema`) + `type <Domain>Details`
    - `<domain>SearchResultSchema = withPagination(...)` + `type <Domain>SearchResult`
    - `<domain>ListSchema = listOfObject(<domain>Schema)` when embedded as a nested list in another schema
    - `<domain>SearchFields` / `<domain>OrderByFields` (`as const`), `<domain>SearchFieldSchema`, `<domain>OrderByFieldSchema`, and `<domain>SearchFilterSchema` + `type <Domain>SearchFilter` + `type <Domain>SearchFilterTSchema` (when adding domain-specific filters, build `_<domain>SearchFilterSchema = buildSearchFilterSchema(...)` and spread `..._<domain>SearchFilterSchema.properties` into a new `t.Object` with `$id: "<Domain>SearchFilter"`).
- Bundle each domain's models in `new Elysia({ name: "<domain>-models" }).model({ ... })` — registering all of the above (`InsertBody`, `UpdateBody`, `<Domain>`, `<Domain>List` if defined, `<Domain>Details`, `<Domain>SearchResult`, `<Domain>SearchFilter`, `<Domain>SearchField`, `<Domain>SortField`) — and register it in `typebox_schemas/elysia_models.ts`.
- **Avoid circular schema imports (`import/no-cycle`)**: Never reference a parent model schema from a child model file that the parent already imports (e.g., `issue_models.ts` imports `issueProgressListSchema`, so `issue_progress_models.ts` must not import `issueSchema`).
- **Enum Single Source of Truth (`typebox_schemas/enums.ts`)**:
    - **Never** import `@orm/*`, `@database/*`, `@tables/*`, or `drizzle-orm` anywhere inside `typebox_schemas/`.
    - Define every enum once in `typebox_schemas/enums.ts` using this exact convention:
        - `export const possible<PluralItemName> = [...] as const;`
        - `export type <ItemName> = (typeof possible<PluralItemName>)[number];` (PascalCase)
        - `export const <camelCaseItemName>Schema = t.UnionEnum(possible<PluralItemName>, { $id: "<ItemName>" });`
        - Register in `enumElysiaModels` (`new Elysia({ name: "enum-models" }).model({ <ItemName>: <camelCaseItemName>Schema })`) — the registered model name, TypeScript type name, and `$id` must all be identical PascalCase.
    - Import `possible<PluralItemName>` from `@schemas/enums` into `database/tables/enums.ts` to construct `pgEnum(...)`. Never duplicate value arrays in `database/tables/`.

---

## Feature Services & Routes (`src/features/<feature>/`)

Reference: `src/features/issues/service.ts` and `src/features/issues/routes.ts`.

### Services (`service.ts`)

- Extend `BaseService<TInsert, TUpdate, TSelect, TDetails, TSearchResult, TSearchFilterTSchema, TSearchFilter>` from `src/features/base_service.ts` as a private class `_XService` and export a singleton: `export const XService = new _XService();`.
- Override `table`, `getSearchMap`, `orderFieldMap`, `insertImpl`, `updateImpl`, `deleteImpl`, `selectByIdImpl`, and `search`.
- Override `get bodyParseMethod(): ContentType { return "multipart/form-data"; }` when accepting file uploads.
- In `search`, build filters with `this.buildDbFilters(filters, conditions)`, run `findMany` and `db.$count(table, dbFilters.where)` in `Promise.all`, and return `{ data, meta: this.getMeta(filters, count) }`.
- For images, use inherited `PrivateImageStorageService` methods (`saveFile`/`saveAllFiles`, `deleteFile`/`deleteAllFiles`). On update/delete, delete old storage keys **only after** the DB mutation succeeds.
- Validate foreign keys via `checkIdExists(table, id)` and throw `BadRequestError` if missing.

### Routes (`routes.ts`)

- Chain `.use(optionalAuthPlugin | authPlugin | adminOnlyProtection | onlyNotLoggedProtection).use(elysiaModels).use(globalErrorHandler)`.
- Attach OpenAPI metadata via `const openApiDetails = getDetails("<module>")` from `src/features/open_api_helper.ts`.
- Reference registered models by string name in `query`, `body`, and `response`; pass `parse: XService.bodyParseMethod` on `POST`/`PATCH`; return `status(200, data)` or `status(201, data)`.
- Mount every route plugin in `src/index.ts`.

---

## Auth & Error Handling

- **Auth plugins** (`src/route-macros/auth-macro.ts`): `authPlugin` (`onlyLoggedProtection`), `optionalAuthPlugin`, `adminOnlyProtection`, `onlyNotLoggedProtection`.
- **User narrowing** (`src/auth/user_class.ts`): Call `user.ensureLoggedIn()`, `user.requireLoggedIn()`, `user.ensureAdmin()`, `user.ensureRole(...)`, or `user.requireLoggedOut()`. When narrowing via `asserts this`, give the variable an explicit type annotation (e.g., `const sessionRes: OptionalUser = ...`) to satisfy TS2775.
- **Errors** (`@error` / `@/error_handler`): Always throw factory helpers (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `DatabaseError`, `InternalServerError`) with `CallerErrorContext` (`{ user: user.errorContext, operation, cause }`). Never return ad-hoc error JSON or leak internal 5xx details.

---

## Testing (Mandatory) & Legacy Warnings

- **Every backend change** requires adding or updating `bun:test` tests under `backend/tests/` and passing `cd backend && bun test`.
- Invoke routes in-process via `app.handle(new Request("http://localhost/..."))` (no running server required). Clean up created records and test users in `afterAll`.
- In new/updated tests, import from `@orm/client`, `@tables/*`, and `@schemas/*`. Do **not** copy stale `@database/db` or `@database/typebox_types/*` imports from older test files.
- `backend/src/__generators/` is unused legacy — do not use it.

---

## Quick Do / Don't Reference

| Do                                                                                   | Don't                                                                                 |
| :----------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------ |
| Import Drizzle primitives from `@orm/core` and `db` from `@orm/client`               | Never import from `drizzle-orm/pg-core`, `drizzle-orm/sqlite-core`, or `@database/db` |
| Export PascalCase types & camelCase schemas; register models in `elysia_models.ts`   | Never export implicit/explicit `any` types or omit `$id` on reusable schemas          |
| Extend `BaseService`, use `globalErrorHandler` + `@error` factories                  | Never return raw error JSON or swallow DB errors silently                             |
| Delete old S3 files only **after** DB update/delete succeeds                         | Never delete existing files before the DB write commits                               |
| Run `bun run generate`, `cd backend && bun test`, `bun run typecheck`, `bun run fmt` | Never skip codegen or tests after backend changes                                     |

**Step-by-step How-To Guides**:

- [Backend Feature Guide](../.agents/skills/basera-backend-feature/SKILL.md)
- [Codegen & Dialect Sync Guide](../.agents/skills/basera-codegen-sync/SKILL.md)
