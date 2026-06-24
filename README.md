# Alivepost Admin

A standalone Next.js admin console for the Alivepost platform. It talks to the
`MarkIAlivepost` backend's admin routes (`/api/v1/admin/login`,
`/api/v1/admin/create`).

## Stack

- Next.js 16 (App Router)
- Tailwind CSS v4 + shadcn/ui (new-york)
- TanStack Query, sonner
- jose (edge JWT verification in middleware)

## Setup

```bash
pnpm install   # or npm install / bun install
cp .env.example .env.local
```

Then set, in `.env.local`:

- `NEXT_PUBLIC_BACKEND_URL` — base URL of the backend (e.g. `http://localhost:3000`)
- `JWT_SECRET` — **must exactly match the backend's `JWT_SECRET`**; used by the
  middleware to verify the admin token. `.env.local` is gitignored, so the
  secret stays out of version control.

```bash
pnpm dev       # runs on http://localhost:3002
```

`next.config.mjs` rewrites `/api/v1/*` to `NEXT_PUBLIC_BACKEND_URL` so the auth
cookie is set on this app's own origin.

## Auth

- `/login` posts credentials to `/api/v1/admin/login`. The backend verifies them
  and responds with an httpOnly `token` cookie — a 30-day HS256 JWT carrying
  `{ id, role: "Admin" }`.
- `middleware.ts` guards `/dashboard/*` with **real verification** via `jose`: it
  checks the JWT signature against `JWT_SECRET`, checks expiry, and requires
  `role === "Admin"`. Anything else is redirected to `/login` and the stale
  cookie is cleared. It fails closed — a missing `JWT_SECRET` denies access.
- This middleware is defense-in-depth for UX. The real security boundary is the
  backend, which independently runs `AuthUser` + `requireRole("Admin")` on every
  protected admin route.

## Routes

- `/login` — admin sign in
- `/dashboard` — landing page
- `/dashboard/enroll-hospital` — enroll a hospital (`/api/v1/hospital/create`,
  admin-only on the backend)
- `/dashboard/create-admin` — create a new admin (`/api/v1/admin/create`,
  admin-only on the backend)

## First admin

`/api/v1/admin/create` is admin-only, so the first admin is seeded from the
backend rather than created through the API:

```bash
cd ../MarkIAlivepost && bun run db:seed:admin
# idempotent — creates super_admin / Admin@123 with no other side effects
```

(The full `bun run db:seed` also creates this admin, but it duplicates some
relational sample data on re-run — prefer `db:seed:admin` for an existing DB.)
