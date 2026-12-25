# Baseraa

Property discovery, direct listing, appointment scheduling, mortgage analysis, market news, and escrow-protected booking platform built with **Next.js 16 (React 19)**, **ElysiaJS (Bun)**, **Drizzle ORM**, and **PostgreSQL** (embedded persistent **PGlite** by default — zero `.env` setup required).

## Quick Start (Zero Config, No `.env` Required)

From the repository root:

```bash
bun run dev
```

This single command:
1. Starts the Elysia backend at `http://localhost:3001`.
2. Initializes an embedded persistent PostgreSQL database at `backend/.data/pglite` (no external Postgres install required).
3. Applies all Drizzle migrations automatically.
4. Seeds realistic demo listings, market articles, and accounts on first boot.
5. Persists uploaded images/videos to `backend/.data/uploads`.
6. Waits for `/health` and starts the Next.js frontend at `http://localhost:3000` (with same-origin rewrites for `/api/v1/*`, `/uploads/*`, and `/health`).

### Production Mode

```bash
bun run start
```

Builds the frontend automatically if `.next/BUILD_ID` does not exist yet, then starts both servers cleanly.

### Two-Terminal Alternative

```bash
# Terminal 1
bun run dev:backend

# Terminal 2
bun run dev:frontend
```

## Demo Accounts

All seeded accounts share the password **`Password123!`**:

| Role | Email | Notes |
| :--- | :--- | :--- |
| Admin | `admin@baseraa.com` | Full Admin Console (`/admin`): moderation queue (1 pending listing), escrow ledger, user verification, Blog CMS |
| Seller / User | `seller@baseraa.com` | Owns the 6 seeded listings (5 approved, 1 pending review) |
| Buyer / User | `buyer@baseraa.com` | Has 1 saved wishlist property, 1 site-visit appointment, 1 saved mortgage analysis, and 1 active escrow reservation |

*(Unified user model: any `user` account can both buy/book and list properties as a seller without separate logins.)*

## Database Management

```bash
bun run db:migrate   # Apply Drizzle migrations (PGlite or external DATABASE_URL)
bun run db:seed      # Run idempotent demo seed manually
bun run db:reset     # Wipe local backend/.data and re-create + re-seed from scratch
```

### Using External PostgreSQL (Optional)

Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/baseraa"
```

When `DATABASE_URL` is set to a `postgres://` or `postgresql://` URL, Baseraa automatically switches from embedded PGlite to `postgres-js` while keeping auto-migration (`AUTO_MIGRATE="true"`) and optional seeding (`AUTO_SEED="true"`).

## Verification Commands

```bash
bun run test         # Backend unit + service + HTTP integration tests
bun run typecheck    # TypeScript checks for backend and frontend
bun run lint         # ESLint check for frontend
bun run build        # Production Next.js build
```
