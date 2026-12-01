# Brand Marketplace Backend

NestJS 11 + Express 5 + Prisma 5 (PostgreSQL) backend for the fictional Syrian
clothing marketplace. Sample data is fictional; payments are simulated.

## Setup

```bash
npm install
cp .env.example .env        # fill DATABASE_URL and JWT_SECRET (local only)
npx prisma migrate deploy   # apply the schema
SEED_ADMIN_PASSWORD='<kept-private>' npm run seed   # fictional sample data
npm run start:dev           # or: npm run build && node dist/src/main.js
```

Health check: `GET /api/v1/health` (public).

Preview logins (buyer + both vendors) share the password `Brand1234!`; the admin
password is never published — it comes from `SEED_ADMIN_PASSWORD` at seed time.

## Tests

```bash
DATABASE_URL='postgresql://...' npm test   # unit + e2e against a real PostgreSQL
npm run lint && npx tsc --noEmit
```

E2E suites boot the full app over HTTP against a real database; they are not
skipped when the database is missing — they fail loudly instead.

## API map (prefix /api/v1)

| Route | Access | Purpose |
| --- | --- | --- |
| POST /auth/register, /auth/login | public | buyer registration and login (JWT, 7d) |
| GET /auth/me | authenticated | current profile |
| POST /vendors/apply, GET /vendors/me | authenticated / VENDOR | open a store (starts PENDING) |
| GET /admin/vendors, POST /admin/vendors/:id/approve|suspend | ADMIN | store review |
| GET /categories, GET /products, GET /products/:slug | public | storefront (ACTIVE products only, paged, category filter, ar/en search) |
| POST /admin/categories | ADMIN | category management |
| POST|GET|PATCH /vendor/products, POST /vendor/products/:id/publish|archive | VENDOR (approved store) | catalog management |
| POST /orders | BUYER | atomic order: server totals, conditional stock decrement, escrow HELD |
| GET /orders, /orders/:id | owner | order tracking |
| POST /orders/:id/cancel | owner (PENDING) | refund escrow, restore stock |
| POST /orders/:id/confirm-delivery | owner (SHIPPED) | release escrow |
| POST /orders/:id/dispute | owner (CONFIRMED/SHIPPED) | open a dispute |
| GET /vendor/orders, POST /vendor/orders/:id/confirm|ship | VENDOR | fulfillment |
| GET /admin/orders, POST /admin/orders/:id/resolve-dispute | ADMIN | oversight, refund or release |
| GET|POST /products/:slug/reviews | public / BUYER | one review per buyer per product |

## Security notes

- bcrypt(10) password hashing; one generic 401 message (no account enumeration).
- Global JWT guard + role guard; routes are private unless marked `@Public()`.
- Money is integer minor units; totals are always computed server-side.
- Stock changes are conditional updates inside the order transaction: two
  concurrent buyers cannot oversell the last unit (covered by a race test).
- Escrow is fully simulated (`SIM-*` references); no real payment credentials.
- Every mutation writes an audit log row.
- helmet, 100 req/min throttling, whitelist validation on every body.
