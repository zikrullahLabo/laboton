# XAMPP product mapping

The storefront now reads `laboton_db_new` through the backend's **`GET /api/v1/catalog`** endpoint and the frontend's server-side `/api/catalog` proxy. It does not import/copy rows into the new `labo_*` tables.

With `CATALOG_SOURCE=legacy`, the standard `GET /api/v1/products`, `GET /api/v1/products/:id` and `GET /api/v1/categories` also read this catalog, retaining pagination and product search/category filtering. Product/category writes are rejected in this mode. `CATALOG_SOURCE=modern` restores the separate `labo_*` product/category CRUD API; the storefront catalog endpoint remains explicitly legacy.

Verified using `D:\xampp\mysql\bin\mysql.exe -u root -h 127.0.0.1 -P 3306 laboton_db_new`:

| Database field | Storefront data |
| --- | --- |
| `tmp_products.id` | Product route ID, serialized as a string |
| `product_name`, `sku`, `series` | Product name and identifiers |
| `category_id` | Joined to active `tmp_categories.id` |
| `price` | JSON price/unit options; first valid option displayed |
| `image_url` | Resolved against the configured Apache asset base |
| `description`, `features`, `applications` | HTML converted to safe text |
| `tmp_product_spec.sku` | Specifications joined by SKU and ordered by position |
| `status` | Only products and categories with status `1` are exposed |

At verification: 416 product rows; 414 belong to both active products and active categories; 124 active categories. Inactive rows remain untouched. Missing/invalid prices display **Request a quote**, with no invented discounts or reviews. Product stock is not recorded in this table, so equipment uses quote requests rather than direct cart purchasing. Cart/quote-brief submissions remain demos. Account login and profiles are now database-backed; see [authentication setup](../backend/AUTH.md).

The legacy PHP product detail view formats these prices in USD. `CATALOG_CURRENCY=USD` preserves those amounts without the demo catalog's fixed exchange-rate conversion. Set `CATALOG_ASSET_BASE_URL=http://localhost/abimed.com/` for the verified local images; change it to the public HTTPS asset base when deploying. Product images were verified through Apache with HTTP 200.

Run `npm run dev` in `backend` and `frontend`. Set `BACKEND_API_URL` in `frontend/.env.local` if the backend address differs from `http://127.0.0.1:4000/api/v1`. Backend `.env` holds the XAMPP MySQL connection. Catalog requests use no-store; reloading the page reads current database values. Errors show a retry action rather than fixture products. The header, home collections, category/product listings, detail pages and quote equipment selector share this catalog. The separate admin workspace still uses its labelled local demo fixtures.

**Do not run migrations or schema push against the legacy tables.** The added Prisma models are partial read-only projections of existing tables, not replacement DDL. The earlier `labo_*` migration is unrelated to these catalog reads. No migration, import, UPDATE, DELETE or ALTER was executed for this integration.
