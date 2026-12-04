# Brand — Syrian Clothing Marketplace (براند)

A multi-vendor e-commerce platform for clothing in Syria, with escrow-protected
simulated payments, a bilingual Arabic-first storefront (RTL) + English, and
role-based surfaces for buyers, vendors and platform admins.

منصة سورية متعددة المتاجر لبيع الملابس مع ضمان محاكى للمدفوعات يحمي المشتري
والبائع وواجهة عربية أولاً مع دعم الإنجليزية وشاشات مخصصة للمشتري والمتجر
والإدارة

> **Sample data is sample content and payments are simulated.** Sham Cash and
> cash on delivery are simulated; no real money is involved. Buyer and
> vendor preview accounts are listed below; admin credentials are never
> published.

## Features

**Storefront (buyers)**
- Editorial Arabic-first storefront with product search, category and store filters
- Product pages with reviews and ratings
- Email/password sign-in with httpOnly session cookies
- Checkout with delivery address, simulated Sham Cash / cash on delivery
- Order tracking with the full lifecycle (review, confirmed, shipped, delivered)

**Vendor dashboard**
- Store status and product/order stats at a glance
- Product management: create (bilingual), publish, archive
- Store orders: confirm and ship with one tap

**Admin console**
- Store applications: approve or suspend
- Dispute resolution: refund the buyer (stock restored, escrow refunded) or
  release to the store, with an optional decision note
- Category management

**Platform**
- Simulated escrow: every payment starts HELD and settles as RELEASED or
  REFUNDED; every state change is audit-logged
- Atomic stock handling: concurrent orders cannot oversell an item
  (race-condition e2e test included)
- JWT auth with role guards (BUYER / VENDOR / ADMIN), bcrypt password hashing
- 48 automated tests: unit + five e2e suites over real HTTP and PostgreSQL,
  with a global teardown that keeps the test database clean

## Architecture

Modular monolith, two deployables:

```
frontend/   Next.js 15 (App Router) · Tailwind 4 · next-intl (ar RTL + en)
backend/    NestJS 11 · Prisma 5 · PostgreSQL
docs/       Plan, screenshots
```

The frontend talks to the backend only through server components and
cookie-forwarding route handlers (`/api/*`), so the session token never
reaches client JavaScript. The API map lives in
[backend/README.md](./backend/README.md).

## Quickstart

Requires Node 20+ and PostgreSQL 14+.

```bash
# backend
cd backend
cp .env.example .env          # edit DATABASE_URL and JWT_SECRET
npm ci
npx prisma migrate deploy
SEED_ADMIN_PASSWORD='pick-a-local-admin-password' npm run seed
npm run start:dev             # http://127.0.0.1:3101/api/v1

# frontend
cd ../frontend
npm ci
BRAND_API_URL='http://127.0.0.1:3101/api/v1' npm run dev   # http://127.0.0.1:3000/ar
```

## Preview accounts (sample)

| Role   | Email                          | Password   |
| ------ | ------------------------------ | ---------- |
| Buyer  | buyer@brand.local         | Brand1234!  |
| Vendor | vendor-sham@brand.local   | Brand1234!  |
| Vendor | vendor-sharq@brand.local  | Brand1234!  |

The admin account is created from `SEED_ADMIN_PASSWORD` at seed time and is
never published.

## Testing

```bash
cd backend
DATABASE_URL='postgresql://brand_test@127.0.0.1:55651/brand_dev' npm test
```

48 tests: health unit tests plus e2e suites for auth, vendors, catalog,
orders + escrow (including an oversell race test) and reviews. A global
teardown wipes the `@example.test` fixture rows after each run; the sample
seed is never touched.

## Screenshots

| | |
| --- | --- |
| ![Storefront home](docs/screenshots/storefront.png) | ![Sign in](docs/screenshots/login.png) |
| ![Checkout](docs/screenshots/checkout.png) | ![Vendor dashboard](docs/screenshots/vendor-dashboard.png) |
| ![Admin console](docs/screenshots/admin-console.png) | |

## Free deployment

The stack deploys on free resources only: two Render free web services plus a
Supabase free Postgres. The repo root carries a [render.yaml](./render.yaml)
blueprint and [docs/DEPLOY-FREE.md](./docs/DEPLOY-FREE.md) walks through the
whole setup, seeding and verification.

## Original spec

The project started from a documentation-only specification; the original
stack list is kept in [TECHSTACK.md](./TECHSTACK.md) and the build plan in
[docs/PLAN-2026-12-01.md](./docs/PLAN-2026-12-01.md).

## Run with Docker

`docker compose up --build` starts PostgreSQL, the NestJS API (:3001) and the Next.js storefront (:3000). Set real secrets via environment before production use. Image builds are tested in CI on every push (see the `docker` workflow).
