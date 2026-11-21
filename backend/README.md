# LABO backend

Express 5, TypeScript, Prisma 7 and MySQL/MariaDB. Node 22.12+ (Node 24 recommended). The storefront now reads the existing XAMPP `laboton_db_new` catalog through `/api/v1/catalog`. See [the verified mapping](../frontend/CATALOG.md). Other commerce APIs still use their separate `labo_*` models.

For the connected customer/staff login, HttpOnly cookies, admin guard and directories, see [AUTH.md](AUTH.md). These use `/api/v1/portal` and existing `tmp_customer`/`tmp_users` accounts; the `/auth` endpoints described below remain the separate modern commerce API.

```
backend/
  prisma/schema.prisma
  prisma/migrations/
  src/
    config/             database and logger
    modules/
      auth/ users/ products/ categories/
      orders/ cart/ quotations/ payments/
    middleware/         authentication and error handling
    utils/
    app.ts
    cluster.ts          production process supervisor
    server.ts
    env.ts
  .env.example
  .env.production.example
  .gitignore
  package.json
  tsconfig.json
```

Package metadata, TypeScript configuration, `.gitignore` and `.env` belong at the backend root so npm, TypeScript, dotenv and Prisma use one project root. `src/env.ts` validates runtime settings. The requested quotation and middleware directories use the standard spellings `quotations` and `middleware`.

## Database status and existing data

The current development connection is **`laboton_db_new`** on **127.0.0.1:3306**, using the supplied XAMPP root/blank-password settings. Catalog reads and local Apache images have been verified. No database migration has been applied. The original screenshots referenced `abimed.com_new`; the user's updated local database is `laboton_db_new`.

The schema defines **new `labo_*` commerce tables** plus partial **read-only legacy mappings** for `tmp_products`, `tmp_categories` and `tmp_product_spec`. The `/api/v1/catalog` endpoint uses those verified mappings directly. With `CATALOG_SOURCE=legacy`, product/category GET endpoints use the legacy catalog and writes are rejected. With `CATALOG_SOURCE=modern`, product/category CRUD uses `labo_*` tables. Other commerce APIs remain separate. Existing rows are not imported. Never use `migrate dev` or `db push` on the populated legacy database with these partial projections: omitted legacy columns must be preserved. Use reviewed additive SQL for any separate commerce setup.

1. Obtain a backup and a schema-only SQL export from the database owner.
2. Copy `.env.example` to `.env` and set the actual connection URL. URL-encode special characters in credentials. Example format: `mysql://USER:PASSWORD@127.0.0.1:3306/abimed.com_new`.
3. Run `npm run db:inspect` to print the existing Prisma schema without overwriting the project schema. This is read-only introspection.
4. Decide whether to retain the new tables alongside the legacy tables or map/import legacy data. When adopting the whole legacy database under Prisma, introspect and baseline it before creating further migrations.
5. Review `prisma/migrations/20261112000000_init/migration.sql` before applying it. It creates only `labo_*` tables. The SQL has been generated offline, not applied.
6. For an existing nonempty database with no Prisma history, `migrate deploy` can refuse initialization (P3005). After confirming none of the new `labo_*` tables conflict, apply the reviewed additive SQL through your database administration tool, then run `npx prisma migrate resolve --applied 20261112000000_init` to baseline these API tables. Mark it applied only after all its tables, indexes and foreign keys have been created and verified. Future reviewed migrations can use `migrate deploy`. If tables already exist, diff and reconcile them first; do not rerun CREATE statements or mark a partial migration applied.

Never run `prisma migrate reset` or `prisma db push --accept-data-loss` against the existing database. Do not run `migrate dev` against a production or populated legacy database: its drift checks can request a reset. Use `migrate deploy` for reviewed additive migrations. See [Prisma's existing database workflow](https://www.prisma.io/docs/orm/prisma-migrate/getting-started).

## Development

```powershell
cd backend
npm.cmd ci
Copy-Item .env.example .env
# Edit .env with actual credentials.
npm.cmd run prisma:generate
npm.cmd run prisma:validate
# For an empty database after migration review (existing database: follow the baseline steps above):
npm.cmd run db:migrate:deploy
npm.cmd run dev
```

For a new, empty, disposable development database, use `npm run db:migrate:dev -- --name your_change` when creating subsequent migrations. Prisma's shadow database may require additional permissions. The application refuses to listen if it cannot connect to MySQL. `.env` is ignored by Git; use environment injection for deployed secrets.

Create an initial administrator with an unused email:

```powershell
$env:ADMIN_EMAIL='admin@your-domain.example'
$env:ADMIN_NAME='Administrator'
$env:ADMIN_PASSWORD='<unique password of at least 16 characters>'
npm.cmd run admin:create
Remove-Item Env:ADMIN_PASSWORD
```

Public registration always creates customers. No endpoint accepts public role assignment. Duplicate administrator emails fail rather than promoting existing users.

## API

### Website manager

Apply `prisma/migrations/20261121000000_site_content/migration.sql` before running the updated site. For a populated legacy database that has not been baselined, apply just this additive SQL with `npx prisma db execute --file prisma/migrations/20261121000000_site_content/migration.sql`. It creates the CMS table and leaves legacy tables intact. Baseline and deploy migrations through the regular release workflow for installations that already track Prisma migrations.

Sign in as portal staff with administrator access and open **Website manager**. Products and categories start from the existing database catalog. Published CMS records override matching legacy entries. Removing a legacy-backed item hides it from the storefront through an override. Hiding a category hides its descendants and their products. New CMS products appear in the enquiry catalog.

**Pages and SEO** lets you add and reorder sections, publish new paths, and append to or replace built-in page content. Choose a placement on the Home page to replace or hide an individual built-in section. A draft or removed customization restores the built-in page when one exists. Use **Website settings** to link published pages from the header or footer. JPEG, PNG, WebP, and GIF uploads up to 2 MB are stored in the CMS database. Image URLs are also supported. Removing a gallery entry removes it from display.

The frontend uses its configured `BACKEND_API_URL` for both published reads and administrator writes. Page content and SEO are read at request time so updates go live without rebuilding. Existing order and quote demos are separate from CMS publishing.

Base URL: `http://127.0.0.1:4000/api/v1`. JSON requests and responses; successful responses use `{ "data": ... }`, failures use `{ "error": "..." }`. Money is serialized as decimal strings. List endpoints accept `page` and `limit` (maximum 100) and return pagination metadata. IDs are Prisma CUIDs.

| Module | Endpoints | Access |
| --- | --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login` | Public, rate limited |
| Auth | `GET /auth/me`, `POST /auth/logout` | Authenticated |
| Users | `PATCH /users/me` | Own name only |
| Users | `GET /users`, `PATCH /users/:id` | Admin; update active flag |
| Products | `GET /products`, `GET /products/:id` | Public; active products only |
| Products | `POST /products`, `PATCH /products/:id`, `DELETE /products/:id` | Admin; delete deactivates |
| Categories | `GET /categories` | Public |
| Categories | `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id` | Admin; related products block deletion |
| Cart | `GET /cart`, `PUT /cart/items/:productId`, `DELETE /cart/items/:productId`, `DELETE /cart` | Own cart |
| Orders | `POST /orders`, `GET /orders`, `GET /orders/:id` | Own orders; admin can list/read all |
| Orders | `PATCH /orders/:id/status` | Admin |
| Quotations | `POST /quotations`, `GET /quotations`, `GET /quotations/:id` | Own quotations; admin can list/read all |
| Quotations | `PATCH /quotations/:id/status` | Admin |
| Payments | `POST /payments`, `GET /payments`, `GET /payments/:id` | Own payments; admin can list/read all |
| Payments | `PATCH /payments/:id/settlement` | Admin; manual payment reconciliation |

Send `Authorization: Bearer <token>` after login. Sessions use random opaque tokens; only SHA-256 token hashes are stored in MySQL. Passwords use salted scrypt. Logout revokes the current session; disabled users lose access immediately. Keep browser access tokens in memory and implement re-login on expiry; this API does not set authentication cookies.

Example register body:

```json
{ "name": "Sample Buyer", "email": "buyer@example.com", "password": "a-unique-long-password" }
```

Example product body (create a category first with `name` and `slug`):

```json
{ "name": "Microscope", "sku": "MIC-001", "slug": "microscope", "description": "Laboratory microscope", "price": "12500.00", "currency": "INR", "stock": 5, "categoryId": "CATEGORY_CUID" }
```

`GET /products` also accepts `categoryId` and `search`. `PUT /cart/items/:productId` accepts `{ "quantity": 2 }` and sets the absolute quantity.

Checkout requires `Idempotency-Key: <unique 8–100 character key>` and a body:

```json
{ "shippingAddress": { "name": "Sample Buyer", "line1": "1 Sample Road", "city": "Mumbai", "state": "Maharashtra", "postalCode": "400001", "country": "IN", "phone": "+919876543210" } }
```

Checkout computes prices from products, snapshots line items, atomically reserves stock and clears the cart using serializable transactions. Retry a 409 concurrency error with the **same** key. Repeating a successful key returns its existing order, including after cart changes; use a new key for a new order. Changing the address under the same key is rejected. Amounts are goods totals only: taxation and delivery charges require business rules before live checkout. Unpaid orders retain stock until an admin cancels them; configure an expiry job before accepting unattended checkout at scale.

Order transitions: `PENDING → PROCESSING → SHIPPED → COMPLETED`; pending/processing orders may be cancelled. Processing requires a settled payment. Cancellation restores stock once and fails any pending payment. A settled order requires a refund before cancellation.

Quotation body:

```json
{ "name": "Sample Buyer", "email": "buyer@example.com", "organization": "Sample Lab", "buyerType": "Business / institution", "equipment": "Microscope", "quantity": 2, "requirements": "Please confirm delivery timing." }
```

Quotation status: `REQUESTED`, `REVIEWING`, `QUOTED`, `CLOSED`. The popup currently saves briefs in browser storage; connecting it requires authenticated API submission and replacing its demo wording after integration.

## Payments

`POST /payments` accepts only `{ "orderId": "ORDER_CUID" }`. It creates/returns one **pending manual/offline payment** using the order's stored amount and currency. It does not charge a card. Customer-supplied amounts and paid statuses are rejected.

Only an administrator who has independently reconciled an actual transfer may submit `{ "status": "SUCCEEDED", "reference": "unique-bank-reference" }` to `/payments/:id/settlement`. Supported transitions are pending to succeeded/failed and succeeded to refunded. Record a refund only after it is completed externally. Settlement actions are logged with the admin ID. Failed payment retries and partial refunds are not implemented. A provider such as Razorpay or Stripe needs its own adapter, credentials, signature verification, webhook replay protection and refund workflow before online payments can go live.

## Production

Use `.env.production.example` as a deployment reference and supply real secrets through your host. Configure exact HTTPS frontend origins and the exact reverse-proxy hop count. Terminate HTTPS at a trusted proxy, keep the database private, and use a restricted runtime database user. Use a separate migration user with DDL privileges. Runtime TLS is configured with `DB_SSL=true` and optionally `DB_SSL_CA`; configure Prisma CLI TLS in `DATABASE_URL` according to your database host.

```powershell
npm.cmd ci
npm.cmd run prisma:generate
npm.cmd run build
# Run reviewed migrations in a release job with the migration credentials:
npm.cmd run db:migrate:deploy
# Start with injected production configuration:
npm.cmd start
```

The Dockerfile builds a non-root runtime image. Run migrations separately from that image (Prisma CLI is a development dependency). Health routes: `/health/live` checks the process; `/health/ready` checks MySQL. Logs are JSON with auth header redaction. SIGTERM/SIGINT drain connections before Prisma disconnects.

Set `WEB_CONCURRENCY=2` (or another worker count up to 32) before running `npm start` or starting the container to enable Node.js clustering. Workers share the same HTTP port. The primary replaces workers that exit after listening and drains all workers on shutdown. The default is one process. Each worker has its own Prisma connection pool, so budget up to `WEB_CONCURRENCY ? DB_POOL_SIZE` connections per instance. Rate limits are shared across workers in one instance. Multiple instances require a shared rate-limit store or gateway limits. Schedule expired-session cleanup, unpaid-order expiration and backups. Add password reset/email verification, monitoring, business tax/shipping rules and a real payment provider as required before a public launch. This scaffold has not been deployed or load tested.

## Verification

```powershell
npm.cmd run prisma:validate
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
npm.cmd audit
```

API and security tests run without MySQL. The MySQL transaction test is explicitly skipped unless `TEST_DATABASE_URL` points to a dedicated database whose name ends in `_test`. Apply migrations to that disposable database before opting in; it creates and removes only its own test records. Example:

```powershell
$env:DATABASE_URL='mysql://USER:PASSWORD@127.0.0.1:3306/labo_api_test'
npm.cmd run db:migrate:deploy
$env:TEST_DATABASE_URL=$env:DATABASE_URL
npm.cmd test
```

Reference: [Prisma MySQL setup](https://www.prisma.io/docs/v7/prisma-orm/quickstart/mysql), [Express production security](https://expressjs.com/en/advanced/best-practice-security/).
