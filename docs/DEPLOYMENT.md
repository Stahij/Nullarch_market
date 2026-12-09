# Nullarch Market — cloud deployment (free staging)

This guide describes the first test deployment. Keep the repository on `main` and use the existing services:

- **Cloudflare Pages** — buyer storefront: `https://nullarch-market.pages.dev`
- **Render Free** — Medusa + Mercur API and the bundled admin/seller dashboards
- **Neon** — existing PostgreSQL database
- **Upstash** — existing Redis database

No new database, Redis instance, paid service, or second storefront deployment is required.

## Render API service

The root `render.yaml` is the deployment source of truth. It configures the service `nullarch-market-api` on `main`, with the monorepo root as the build context.

- Build: `bun install --frozen-lockfile && bun run build:api`
- Start: `cd packages/api && bun run migrate && bun run start`
- Health check: `/health`
- Public API origin: `https://nullarch-market-api.onrender.com`

Render Free does not support `preDeployCommand`, so the start command runs Medusa's safe migration command before starting the API. Migrations are not the demo seed script; no demo products or fake orders are inserted.

## Values configured by the Blueprint

The Blueprint supplies the known public origins and generates these secrets automatically:

- `JWT_SECRET`
- `COOKIE_SECRET`
- `STOREFRONT_REVALIDATE_SECRET`

It also sets `STORE_CORS`, `ADMIN_CORS`, `VENDOR_CORS`, `AUTH_CORS`, `MERCUR_BACKEND_URL`, `VITE_MERCUR_BACKEND_URL`, and `FILE_BACKEND_URL`.

Render preserves generated secrets and existing environment variables when the Blueprint is synced. Do not replace generated secrets during routine deployments.

## Two existing credentials that still have to be connected once

These values must remain secrets and must never be committed to GitHub:

- `DATABASE_URL` — Neon PostgreSQL connection string. Use the Neon pooled or direct connection string that is compatible with the Medusa migration/runtime; keep TLS settings supplied by Neon.
- `REDIS_URL` — Upstash Redis TLS connection URL.

The Render Blueprint keeps these as `sync: false` so their values are entered in Render's secret settings, not stored in this repository. If the Render service already has them, leave the existing values untouched. A Blueprint sync does not overwrite `sync: false` values on an existing service.

## Existing Cloudflare Pages storefront

The storefront is already deployed separately. Its build needs these variables in Cloudflare Pages:

- `VITE_MEDUSA_BACKEND_URL=https://nullarch-market-api.onrender.com`
- `VITE_MEDUSA_PUBLISHABLE_KEY` — a public Medusa publishable key created once in the admin after the API is running.

The publishable key is designed to be exposed in the browser; do not use a secret API key here. If these variables are already present in Cloudflare Pages, do not re-enter them. Updating the API does not erase Cloudflare Pages environment variables.

The publishable key is the one unavoidable setup step that depends on the running Medusa admin. It is not a server secret and cannot be safely invented in the repository.

## Free-tier test limitations

- Render Free services can sleep after inactivity and may take time to wake. This is acceptable for staging, not production.
- Render's local filesystem is ephemeral. Do not rely on local product-image uploads surviving restarts or redeploys. Use this deployment to test catalog and workflows without treating uploaded files as durable.
- Payment, delivery, transactional email, backups, and production-grade file storage are not configured. Checkout must remain disabled for real payments.
- No seed script is run automatically. Demo seed data is not live inventory.

## First test sequence

1. Confirm the existing Neon and Upstash URLs are present in Render's secret settings.
2. Sync the Blueprint and deploy the API.
3. Check `/health`, then open `/dashboard` and create the first operator account.
4. Create a publishable key once and add it to Cloudflare Pages only if it is not already configured.
5. Rebuild the existing Cloudflare Pages project and test catalog, customer access, seller registration, and product workflows.

Never paste secret credentials into chat or commit them to the repository.
