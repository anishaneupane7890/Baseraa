# Baseraa Backend (Bun + ElysiaJS + Drizzle ORM + PostgreSQL)

HTTP API and domain service backend for **Baseraa** (buying, selling, and renting homes, land, and apartments with escrow booking reservations, ultimatum deadlines, site-visit appointments, wishlists, mortgage quotes, and market news).

## Zero-Config Startup (No `.env` Required)

```bash
bun run dev    # Start Elysia API (auto-migrates PGlite at .data/pglite & seeds demo data)
bun run start  # Start without watch mode
```

No external PostgreSQL instance or `.env` file is required for local development:

- When `DATABASE_URL` is unset, the server uses persistent embedded **PGlite** at `backend/.data/pglite`.
- Uploaded media persists to `backend/.data/uploads`.
- Drizzle migrations run automatically on boot (`AUTO_MIGRATE="false"` to disable).
- Demo accounts, 6 listings (5 approved, 1 pending), 3 blog posts, and sample buyer/seller activity are seeded automatically when the database is empty (`AUTO_SEED="false"` to disable).

See [../README.md](../README.md) for demo credentials and the single-command root runner (`bun run dev`).

## Scripts

```bash
bun run dev        # Start Elysia server with watch mode
bun run start      # Start Elysia server
bun test           # Run TypeBox, service, runtime/seed, and HTTP route integration tests
bun run typecheck  # TypeScript check (tsc --noEmit)
bun run db:check   # Validate Drizzle migrations & schema snapshots
bun run db:migrate # Run migrations (embedded PGlite or external DATABASE_URL)
bun run db:seed    # Run idempotent demo seed
bun run db:reset   # Wipe local .data and re-create + re-seed
```

## Optional Environment Variables (`.env`)

Copy `.env.example` to `.env` only when overriding defaults:

| Variable                   | Default                                       | Description                                                            |
| :------------------------- | :-------------------------------------------- | :--------------------------------------------------------------------- |
| `DATABASE_URL`             | `""` (PGlite at `.data/pglite`)               | PostgreSQL URL (`postgresql://...`) or `pglite://memory`               |
| `AUTO_MIGRATE`             | `true`                                        | Run Drizzle migrations automatically on startup                        |
| `AUTO_SEED`                | `true`                                        | Seed demo data automatically when `users` is empty                     |
| `PORT`                     | `3001`                                        | HTTP server port (`frontend/` defaults to `3000`)                      |
| `HOSTNAME`                 | `0.0.0.0`                                     | Network interface bind address                                         |
| `CORS_ORIGINS`             | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed origins (with credentials)                     |
| `SESSION_COOKIE_NAME`      | `baseraa_session`                             | `HttpOnly` cookie name for browser sessions                            |
| `UPLOAD_DIR`               | `.data/uploads`                               | Local disk directory for uploads (`"memory"` for ephemeral mode)       |
| `ESCROW_SWEEP_INTERVAL_MS` | `60000`                                       | Background interval to expire overdue seller ultimatums (`0` disables) |

## Authentication & Error Format

- **Dual Session Transport**: `POST /api/v1/auth/register` and `POST /api/v1/auth/login` return `sessionToken` + `session` (without `tokenHash`) and set an `HttpOnly`, `SameSite=Lax` cookie (`baseraa_session`). Protected routes accept `Authorization: Bearer <token>` first, then the cookie.
- **Unified User Account**: All regular accounts register with `role = 'user'` (`BSR-ACC-*`). Any `'user'` can act as buyer on other listings and seller on their own listings.
- **Error Envelope**: All HTTP errors return `{ "error": { "code": "...", "message": "...", "details?": { ... } } }` with status codes mapped from `ServiceError` (`401`, `403`, `404`, `409`, `410`, `412`, `422`), `400` (`PARSE_ERROR`), and `500` (`INTERNAL_ERROR`).

## API Endpoints (`/api/v1`)

| Group                  | Endpoints                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Health & Media**     | `GET /health`, `GET /api/v1/health`, `POST /api/v1/media/upload`, `GET /uploads/*`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **Auth**               | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/sessions/revoke-all`, `POST /auth/password/change`, `POST /auth/password/forgot`, `POST /auth/password/reset`, `POST /auth/admin/bootstrap`                                                                                                                                                                                                                                                                                                                                                   |
| **Users**              | `GET /users/me`, `PATCH /users/me`, `DELETE /users/me`, `GET /users/:id`, `PATCH /users/:id`, `DELETE /users/:id`, `POST /users/:id/sessions/revoke-all`                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Properties & Media** | `GET /properties`, `GET /properties/mine`, `POST /properties`, `GET /properties/:idOrSlug`, `PATCH /properties/:id`, `DELETE /properties/:id`, `GET /properties/:propertyId/media`, `POST /properties/:propertyId/media`, `POST /properties/:propertyId/media/upload`, `PUT /properties/:propertyId/media/reorder`, `POST /properties/:propertyId/media/:mediaId/primary`, `PATCH /properties/:propertyId/media/:mediaId`, `DELETE /properties/:propertyId/media/:mediaId`                                                                                                                |
| **Wishlists**          | `GET /wishlists`, `GET /wishlists/:propertyId/status`, `PUT /wishlists/:propertyId`, `POST /wishlists/:propertyId/toggle`, `DELETE /wishlists/:propertyId`                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Appointments**       | `POST /appointments`, `GET /appointments/buyer`, `GET /appointments/seller`, `PATCH /appointments/:id/decision`, `POST /appointments/:id/cancel`                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Escrow**             | `POST /escrow/bookings`, `GET /escrow/bookings/buyer`, `GET /escrow/bookings/seller`, `GET /escrow/bookings/:id`, `POST /escrow/bookings/:id/cancel`, `POST /escrow/bookings/:id/verify-fee`, `POST /escrow/bookings/:id/seller-decision`, `POST /escrow/bookings/:id/full-payment`, `POST /escrow/bookings/:id/verify-full-payment`, `POST /escrow/bookings/:id/confirm-transfer`, `POST /escrow/bookings/:id/release-payout`, `POST /escrow/bookings/:id/refund`                                                                                                                        |
| **Mortgage**           | `POST /mortgage/quote`, `GET /mortgage/analyses`, `POST /mortgage/analyses`, `GET /mortgage/analyses/:id`, `PATCH /mortgage/analyses/:id`, `DELETE /mortgage/analyses/:id`                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Blog**               | `GET /blog/posts`, `GET /blog/posts/featured`, `GET /blog/posts/:slug`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **Dashboards**         | `GET /dashboards/me`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Admin**              | `GET /admin/dashboard`, `POST /admin/accounts`, `GET /admin/users`, `PATCH /admin/users/:id/verified`, `GET /admin/properties/moderation-queue`, `PATCH /admin/properties/:id/moderation`, `PATCH /admin/properties/:id/title-verified`, `PATCH /admin/properties/:id/featured`, `GET /admin/escrow/bookings`, `POST /admin/escrow/sweep-expired`, `GET /admin/blog/posts`, `POST /admin/blog/posts`, `PATCH /admin/blog/posts/:id`, `POST /admin/blog/posts/:id/publish`, `POST /admin/blog/posts/:id/unpublish`, `PATCH /admin/blog/posts/:id/featured`, `DELETE /admin/blog/posts/:id` |
