# Baseraa Frontend (Next.js 16 + React 19 + Tailwind CSS v4)

Modular web frontend for the **Baseraa Property Discovery Platform**, proxying `/api/v1/*`, `/uploads/*`, and `/health` to the backend at `http://localhost:3001` via Next.js same-origin rewrites (`next.config.ts`).

## Getting Started (No `.env.local` Required)

Recommended — run backend + frontend together from the repository root:

```bash
cd ..
bun run dev
```

Or run the frontend standalone (with the backend running on port `3001`):

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Optional Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` only when overriding defaults:

| Variable               | Default                 | Description                                                                 |
| :--------------------- | :---------------------- | :-------------------------------------------------------------------------- |
| `BACKEND_INTERNAL_URL` | `http://localhost:3001` | Target origin for Next.js `/api/v1/*`, `/uploads/*`, and `/health` rewrites |
| `NEXT_PUBLIC_API_URL`  | `""` (same-origin)      | Override only if calling the API directly across origins                    |

## Scripts

```bash
bun run dev          # Development server on http://localhost:3000
bun run build        # Production build (Turbopack)
bun run start        # Production server
bun run lint         # ESLint check
bunx tsc --noEmit    # TypeScript check
```
