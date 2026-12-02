# Nullarch Market — cloud deployment (staging first)

This guide uses Railway as a first staging target because the repository is a Bun workspace monorepo. It does not create a Railway project or authorize billing; those actions require the owner's account.

## Services to create

Create a project from this GitHub repository and keep the deployment branch on `main`. Use the repository root as the workspace/build context; do not set the service root to `packages/api`, because the API references the admin and vendor workspace packages.

Create these services:

1. **API** — package `@acme/api`
2. **Buyer storefront** — package `@nullarch/storefront`
3. **PostgreSQL**
4. **Redis**

Use Railway's variable-reference picker to connect the API's `DATABASE_URL` to PostgreSQL and `REDIS_URL` to Redis. Do not expose database or Redis ports publicly.

## API service commands

Build command (from repository root):

```bash
bun install --frozen-lockfile && bun run build:api
```

Start command:

```bash
cd packages/api && bun run migrate && bun run start
```

The `migrate` script applies Medusa migrations and safe link changes before the API starts. It does not run the demo seed script.

Set API variables in the service's secret/environment settings:

- `DATABASE_URL` — reference to the PostgreSQL service
- `REDIS_URL` — reference to the Redis service
- `JWT_SECRET`, `COOKIE_SECRET`, `STOREFRONT_REVALIDATE_SECRET` — unique random secrets
- `STORE_CORS` — buyer storefront's HTTPS origin
- `ADMIN_CORS`, `VENDOR_CORS`, `AUTH_CORS` — the actual HTTPS origins that will access the API
- `MERCUR_BACKEND_URL`, `VITE_MERCUR_BACKEND_URL` — the API's public HTTPS origin
- `FILE_BACKEND_URL` — API origin plus `/static`

Railway supplies `PORT`; Medusa's runtime reads it from the environment.

## Buyer storefront service

Build command (from repository root):

```bash
bun install --frozen-lockfile && bun run build:storefront
```

Start command:

```bash
cd apps/storefront && bun run start
```

Set these **build-time** variables before building:

- `VITE_MEDUSA_BACKEND_URL` — API's public HTTPS origin
- `VITE_MEDUSA_PUBLISHABLE_KEY` — publishable key created in the Medusa admin

The publishable key is intended for browser use. Never place a secret API key in a `VITE_*` variable.

## Before real sellers or orders

The current API uses local file storage as a starter. Railway's service filesystem is not a durable product-image store; configure S3-compatible object storage and the corresponding Medusa file provider before accepting real seller uploads.

Payment provider, shipping/delivery, transactional email, domain, backups, and region-specific tax rules must also be configured before live checkout. Keep staging separate from production and verify the first database migration before enabling seller registration.
