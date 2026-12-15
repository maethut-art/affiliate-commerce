# Affiliate Commerce

A marketplace for buyers, sellers and an admin, built around an affiliate program: registration, approval, links, commission transactions and payouts.

| | |
|---|---|
| `apps/web` | Next.js 16 (App Router) · TypeScript 5 · Tailwind 4 · Zustand · TanStack Query |
| `apps/api` | NestJS 11 · REST + OpenAPI 3.0 · feature modules · PostgreSQL (Drizzle) |

## Run it

```bash
npm install
npm run dev:api     # http://localhost:4000/api   (OpenAPI docs: /api/docs)
npm run dev:web     # http://localhost:3000
```

No database setup is needed in development. Without `DATABASE_URL` the API runs PostgreSQL in-process (PGlite) and keeps its data in `apps/api/.pglite`. Delete that folder to reset, or run `npm run db:reset` (works for PGlite and PostgreSQL) to clear every table and load the demo data again. Stop the API first when using PGlite. To use a real PostgreSQL server, set `DATABASE_URL=postgres://…`. The same migrations in `apps/api/drizzle/` run on startup.

An empty database is seeded with demo data. Every demo account uses the password `password123`.

| Account | Role |
|---|---|
| `admin@demo.test` | Admin |
| `seller@demo.test`, `seller2@demo.test` | Sellers |
| `buyer@demo.test` | Buyer |
| `affiliate@demo.test` | Approved affiliate (link `NOKDEMO1`) |
| `pending@demo.test` | Affiliate waiting for approval |

Other commands: `npm test` runs the API unit and end-to-end tests. `npm run lint:arch` checks the module dependency rules.

## Run with Docker

Runs PostgreSQL, the API and the web app together (needs Docker Desktop or Docker Engine with Compose):

```bash
docker compose up --build
```

- Web: http://localhost:3000 · API: http://localhost:4000/api · API docs: http://localhost:4000/api/docs
- The database is kept in the `db-data` volume. An empty database is seeded with the demo data on first start.
- `docker compose exec api node dist/reset-db.js` clears all data and loads the demo data again, while the stack keeps running.
- `docker compose down -v` stops everything and deletes the database.
- Set `JWT_SECRET` (and optionally `POSTGRES_PASSWORD`) in your shell or a root `.env` file before deploying anywhere real.
- `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` are baked into the web build. They are the addresses the browser uses; change them in `docker-compose.yml` (`web.build.args`) if the app is served from another host.

## Affiliate rules

| | |
|---|---|
| Who can join | Any buyer or seller can apply. The admin approves or rejects. |
| Who sets the rate | The admin sets a default % and optional per-category %. |
| Who pays | The platform. Commission is not deducted from the seller. |
| When it is payable | After the admin approves it. Approval is only possible once the order is COMPLETED. |

```
Affiliate:   PENDING ──approve──▶ APPROVED ──suspend──▶ SUSPENDED ──reinstate──▶ APPROVED
                    └─reject──▶ REJECTED (can re-apply)

Commission:  PENDING ──admin approve (order COMPLETED)──▶ APPROVED ──payout──▶ PAID
                    └─admin reject / order cancelled──▶ REJECTED
```

1. An approved affiliate opens a product and clicks **Get my link**, which gives `/products/:id?ref=CODE`.
2. A visitor opens the link. The click is recorded and the code is remembered for **30 days**; the last click wins.
3. At checkout the code is sent with the order. The API creates **one commission transaction per order** with a line for each item that is in the seller's running **affiliate campaign**: `item price × qty × campaign rate`, rounded down to the satang. Items not in a running campaign earn nothing. The rate is stored with the commission, so later changes don't affect it.
4. No commission is created for self-referrals (the affiliate is the buyer or the seller), unknown codes, links of affiliates who are not approved, or orders with no campaign product.
5. Seller ships → buyer confirms receipt → the admin approves the commission → the admin records a bank transfer reference → all approved commissions of that affiliate become PAID in one payout.

**Who sets what.** Sellers run affiliate campaigns (Seller center → Affiliate campaigns): a name, a start and end, and a commission of 1–50% on each chosen product. A product can be in only one campaign at a time, and the seller pays the commission. Separately, the admin sets the **platform fees** (Admin → Fees), charged on every sale like Shopee:

| Fee | How it's worked out | Demo value |
|---|---|---|
| Commission fee (GP) | item price × qty × category rate (or the default) | 5%; electronics 3%, beauty 10% |
| Transaction fee | order total × rate | 3% |
| Fee per order | flat amount | ฿1 |
| VAT | (GP + transaction fee + fee per order) × rate | 7% |

Each part is rounded down to the satang and stored on the order at checkout. The seller's order shows what they receive: `total − GP − transaction fee − fee per order − VAT − affiliate commission`.

All money is stored as integer **satang** and all rates as **basis points** (500 = 5%).

## Backend layout

```
apps/api/src/
  main.ts              bootstrap: prefix, CORS, Swagger, shutdown hooks
  app.module.ts        root module: config + feature modules
  config/              env.validation.ts (zod) + registerAs() configs: app, auth, database
  common/              cross-cutting: guards (JWT, roles), decorators (@Public, @Roles, @CurrentUser),
                       exception filter, domain errors, event bus, money utils
  database/            Drizzle client module, seeds/ (demo data)
  modules/
    auth/              register / login / me, JWT
    users/             user accounts
    categories/        product categories
    products/          catalog + seller product management
    fees/              platform fees: GP per category, transaction fee, fee per order, VAT
    orders/            checkout (one order per seller, fees stored on the order), order status
    affiliates/        applications, admin approval, links, clicks
    campaigns/         sellers' affiliate campaigns: commission per product, with dates
    commissions/       commission transactions (at campaign rates), payouts
```

Each module follows the same shape: `<name>.module.ts`, `<name>.controller.ts` (HTTP only), `<name>.service.ts` (business logic), `<name>.repository.ts` (Drizzle queries), `dto/` (validated request bodies), `entities/` (Drizzle tables + row types). Pure business rules that are worth unit-testing on their own live in `<name>.rules.ts` next to a `.rules.spec.ts`.

Every route requires a bearer token unless it is marked `@Public()`; `@Roles(...)` restricts it further.

Modules talk to each other through their exported services, or through the published events in `common/events/integration-events.ts`: `order.placed` and `order.status_changed` (orders → commissions). Today they go through an in-process `EventBus`; a Kafka consumer could replace it without changing business code.
