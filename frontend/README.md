# LABO frontend

Responsive laboratory equipment storefront built with Next.js App Router and React.

## Run

From this directory, run `npm.cmd run dev` on Windows (or `npm run dev` elsewhere), then open http://localhost:3000.

## Routes

- `/`: storefront homepage
- `/products`: searchable catalog with category filters and price/name sorting
- `/products/[id]`: equipment details and specifications
- `/categories`: all six equipment categories
- `/about` and `/contact`: company introduction and demo enquiry form
- `/login` and `/register`: demo account forms
- `/account`: editable browser-local profile
- `/cart`: quantities, removal and totals
- `/checkout`: delivery form and demo order placement
- `/orders`: browser-local demo order history
- Unknown routes show a custom 404 page.

## Structure

`app/Components` contains the shared header, footer, search, equipment illustrations, product cards, sample catalog and client store. Route folders contain page entry points. `app/globals.css` defines the base styles, while `app/Components/storefront.css` contains the scoped white, navy and royal-blue storefront design. The sibling `backend` directory is empty.

## Demo behavior

Catalog data, prices and specifications are illustrative. Cart, profile and orders persist in localStorage on this browser. Accounts do not authenticate against a server; passwords are not stored. Checkout does not collect payment or create shipments. Contact messages are not transmitted. No real address or password is needed.

## Validation

`npm.cmd run lint` and `npm.cmd run build`.

## Premium storefront

The homepage follows a minimal corporate B2B + B2C layout: navy equipment hero, royal-blue calls to action, product collections, categories, application areas, business purchasing, equipment guides and newsletter signup. Inter variable typography is hosted locally with its license in `public/fonts`. Animations respect reduced-motion preferences.

- Individual purchasing uses the existing product, cart and demo checkout flow.
- `/quote` prepares a business or individual equipment brief. Product quote buttons preselect equipment using the URL. The brief saves under `labo-quotes-v1` in this browser and can be downloaded as text; it is not transmitted to a sales team.
- `/resources` and `/resources/[slug]` contain three original laboratory purchasing and planning guides.
- Newsletter signup saves a demo interest record under `labo-newsletter` in this browser. It is not connected to an email service.

The store uses the existing locally hosted Unsplash photography and equipment illustrations. Imagery and sample prices are illustrative. Storefront styles are scoped so the admin studio retains its own design.

## Admin studio

Open `/admin` for the animated laboratory administration dashboard. A link is also available in the storefront footer.

- `/admin/products`: searchable, sortable product table; active/draft/low-stock filters; pagination; add/edit forms; confirmed removal; CSV export.
- `/admin/categories`: create categories and remove empty categories.
- `/admin/orders`: inspect browser-local storefront demo orders.
- `/admin/customers`: view demo account and checkout contacts.
- `/admin/activity`: product, category and settings change history.
- `/admin/settings`: workspace name, contact email, low-stock threshold and inventory export.

Product forms include image uploads (JPG, PNG or WebP, up to 800 KB) and four locally hosted Unsplash photo choices. Photo source links are included in the editor, workspace settings and `public/images/lab/credits.json`. Photos illustrate laboratory equipment and do not represent exact product models.

Admin data persists under `labo-admin-v1` in localStorage. The admin catalog is separate from the storefront sample catalog. This is a frontend prototype without server authentication, roles or database integration. Orders and customer views read the existing storefront demo store. Do not enter sensitive information.

The interface includes native modal dialogs, keyboard dismissal, visible focus states, mobile navigation, responsive tables and reduced-motion support. Browser verification covered product CRUD, photo upload, CSV export, categories, settings persistence, activity history, mobile navigation and the storefront layout.
