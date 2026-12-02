# Nullarch Market — setup

This repository starts from the official Mercur basic marketplace template. The API is Medusa + Mercur; PostgreSQL stores commerce data and Redis is used by the backend infrastructure.

## Local development prerequisites

- Node.js 22.22+
- Bun 1.3+
- Docker with Docker Compose
- Git

## 1. Configure local services

From the repository root:

```bash
cp .env.example .env
```

Edit the root `.env`: change `POSTGRES_PASSWORD` and use the exact same password in `DATABASE_URL`. Replace `JWT_SECRET`, `COOKIE_SECRET`, and `STOREFRONT_REVALIDATE_SECRET` with unique random values. These are development-only secrets; never use them in production.

Copy the configured environment into the API package:

```bash
cp .env packages/api/.env
```

The API template at `packages/api/.env.template` documents the same backend settings if you prefer to configure that file separately.

Start PostgreSQL and Redis:

```bash
docker compose up -d postgres redis
docker compose ps
```

The compose file binds service ports to localhost only. It is for development, not a public production database.

## 2. Install and run

```bash
bun install
bun dev
```

Development services:

- API: `http://localhost:9000`
- Admin Vite app: `http://localhost:7000`
- Vendor Vite app: `http://localhost:7001`
- Buyer storefront: `http://localhost:3000`

The storefront reads real products, regions and customer orders from Medusa/Mercur. Set `VITE_MEDUSA_BACKEND_URL` and the public `VITE_MEDUSA_PUBLISHABLE_KEY` in the root environment before using it. Create the publishable key in the Medusa admin; do not expose secret API keys in Vite variables.

The backend also mounts the dashboards at `/dashboard` and `/seller` according to the Mercur configuration.

## 3. First admin

Create the first operator account with the Medusa CLI from the API package directory:\n\n```bash\ncd packages/api\nbun run medusa user --email YOUR_ADMIN_EMAIL --password 'YOUR_STRONG_PASSWORD'\n```\n\nUse your own email and a unique strong password. Do not use demo seller/catalog seed data as real marketplace inventory.

The repository contains a sample `packages/api/src/scripts/seed.ts` for demonstration only. It is intentionally not part of the normal startup process. Run it only in a disposable development database after reviewing its demo content.

## Production notes

- Use managed PostgreSQL and Redis with private networking/TLS; do not expose database ports publicly.
- Set strong unique JWT and cookie secrets in the hosting provider's secret manager.
- Set production CORS origins explicitly.
- Configure a public `FILE_BACKEND_URL` or object storage before accepting product images.
- Configure a real payment provider, shipping integrations, email, domain and backups before taking live orders.
- Keep the marketplace international: country, currency, payment and delivery settings must be configured per region rather than hard-coded globally.
