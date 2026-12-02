# Nullarch Market

Nullarch Market is an international multi-vendor marketplace built on the official Mercur basic template (Medusa v2 + Mercur).

The platform is designed for sellers and buyers across multiple countries. Russia is the initial seller-market focus; Kazakhstan, Belarus and other regions are part of the regional rollout. Country, currency, payment, delivery and tax rules must remain configurable by region—not hard-coded into one global checkout.

## Current foundation

- Mercur marketplace API on Medusa
- Operator/admin dashboard
- Seller dashboard
- Mobile-first buyer storefront (real API data; no demo catalog)
- PostgreSQL and Redis infrastructure
- Mercur's marketplace modules and workflows

This repository is currently the scaffold and infrastructure setup stage. The public buyer storefront, branded customer/seller experience, production payment provider and shipping integrations are not yet finished.

## Getting started

Read [docs/SETUP.md](docs/SETUP.md) for environment setup, local PostgreSQL/Redis, and development commands.

Quick start from a development machine:

```bash
cp .env.example .env
cp packages/api/.env.template packages/api/.env
# Edit both env files and generate unique secrets first.
docker compose up -d postgres redis
bun install
bun dev
```

Development endpoints:

- API: `http://localhost:9000`
- Admin dashboard: `http://localhost:7000`
- Seller dashboard: `http://localhost:7001`

## Important data policy

The sample `packages/api/src/scripts/seed.ts` contains demo catalog content. It is not real seller inventory and is not run by normal startup. Do not use demo data, fake sales, or mock payment history as live marketplace data.

## Development principles

- Keep `main` as the only project branch.
- Never commit `.env`, credentials, API keys, or payment secrets.
- Keep regional configuration extensible for international buyers and sellers.
- Use real backend records for financial, order, seller and product information.
- Build on Mercur's official marketplace functionality instead of replacing it with a static HTML mockup.

## Upstream

- [Mercur](https://github.com/mercurjs/mercur)
- [Mercur documentation](https://docs.mercurjs.com)
- [Medusa documentation](https://docs.medusajs.com)
