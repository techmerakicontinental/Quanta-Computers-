# Quanta Computures

Next.js App Router storefront foundation for a computer hardware and custom PC shop. The workspace also contains a separate Janaai Agrotech project; this application lives in `quanta-computures/` and does not modify that app.

## Run locally

Requires Node.js 20.9+ and PostgreSQL 14+. From this directory:

```sh
cp .env.example .env.local
npm install
npm run dev
```

The sample catalog renders without a database. Copy `.env.example` to `.env.local`, set `DATABASE_URL`, `DIRECT_URL`, and the Supabase project URL/publishable key, then run `npm run db:generate`, `npm run db:migrate`, and `npm run db:seed` to initialize PostgreSQL. For local development, the Supabase Session pooler connection (port 5432) can be used for both database URLs. For serverless deployment, use the Transaction pooler (port 6543 and `pgbouncer=true`) for `DATABASE_URL` and a direct or Session pooler URL for `DIRECT_URL`. Seeded sample products are marked `isSample` and never qualify for checkout. Set `SEED_DEMO_PUBLISHED=true` before seeding a local development database to display them in the storefront; leave it unset by default.

## Integrations and security boundary

- The current storefront, product catalog, filters, local browser cart, and component selection are development features backed by explicitly labeled sample catalog data.
- Product images use typography/emoji placeholders. Configure Supabase Storage and product image records before launch.
- Supabase email/password sign-in and registration use server actions and Zod validation. Middleware refreshes cookie sessions and admin checks call `getUser()` on the server. Configure URL/anon key and enable email auth. Customer profile, address, wishlist, and saved-build database workflows are not yet connected. The admin route checks the verified Supabase user and trusted `app_metadata.role === "ADMIN"`; only a trusted server process should assign that claim. Admin CRUD/API operations are still unimplemented.
- When `DATABASE_URL` is configured, the storefront reads published products and structured specifications from PostgreSQL via Prisma. Without it, the app uses the clearly labeled in-memory sample catalog. The provided seed marks sample products unpublished; publish them deliberately in a controlled development environment before viewing seeded rows.
- Checkout requires a signed-in Supabase customer and configured database. Server actions validate address/cart data, recalculate prices from published non-sample rows, check stock and atomically allocate quantities, save order item/address snapshots, and support COD or Razorpay Orders API creation. The browser callback is checked with a server HMAC and Razorpay payment fetch before an online order is confirmed; the browser never marks payment as successful by itself. This flow has not been tested against Razorpay test credentials. Pending-payment stock release, verified webhook reconciliation, refunds, notifications, COD limits, tax/shipping rules, and a security review remain before production.
- Admin UI, CRUD, customer management, email, coupons, banners, and reviews are not implemented. Do not deploy this preview as a live store.
- The builder compares structured socket, memory, form factor, GPU clearance, storage interface, cooler support, and PSU requirements only where data exists. Missing specifications produce an unavailable state. Builds currently persist only in component state and are not yet saved to accounts.

## Database

`prisma/schema.prisma` defines relational models for users/profiles, addresses, catalog/specifications/inventory, builds, carts, wishlists, orders/payments, coupons, reviews, and banners. Order line items include name, price, and detail snapshots. Seed catalog data is illustrative only.

## Environment variables

See `.env.example`. The Supabase publishable key is intended for client-safe use; the app currently uses it only in server/middleware clients. Keep `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, `DATABASE_URL`, and `DIRECT_URL` server-only. Never prefix secrets with `NEXT_PUBLIC_`. Set `NEXT_PUBLIC_SITE_URL` to the canonical production origin before launch.

## Store administration

Use /admin/login with Supabase Auth. Assign roles only in trusted app_metadata.role. ADMIN manages operations, SUPER_ADMIN also assigns roles, INVENTORY_MANAGER handles catalog and stock, ORDER_MANAGER handles fulfillment. The first Super Admin needs a trusted Supabase administrator. Rotate previously shared passwords before handling real orders.

Run npm ci, npm run db:generate, npm run db:deploy and npm run build with database environment variables loaded. For local tests use node --env-file=.env.local --import tsx --test lib/tests/admin.test.ts. Database fixtures roll back.

Set SUPABASE_SERVICE_ROLE_KEY on the server and create a public product-images bucket with server-only writes for uploads and team management. HTTPS image URLs work independently. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET server-side. Subscribe /api/payments/webhook to payment.captured and refund.processed. Verify in test mode before accepting payments. Use Payments to reconcile pending refunds before retrying. Cancellations restore unshipped stock once. Inspect returned goods before manual restocking. Review abandoned pending payments before cancellation. Backorders are disabled. Email notification settings store preferences only. Invoices use browser print to PDF. Reports use India dates and CSV downloads are limited to 10,000 records.


### Customer confirmation emails

Set Supabase Authentication → URL Configuration → Site URL to
`https://quanta-computures.vercel.app` and add
`https://quanta-computures.vercel.app/login` to Redirect URLs.
Set NEXT_PUBLIC_SITE_URL to the production origin in Vercel. Keep localhost
only in local development and in the additional development redirect list.
After confirming, sign in with the registered email and password.
## PC builder model assets

Place licensed, self-contained, uncompressed GLB files in public/models and redeploy.
Use the admin product specifications editor, one key=value per line:

    model3d=example-case-white.glb
    color=white
    caseDesign=glass

Use simple filenames (letters, numbers, hyphens or underscores). Give each finish its own
GLB with baked materials. Use +Y up, front toward +X and window toward +Z, with
parts oriented as installed. Avoid opaque window materials and use an empty chassis.
The viewer centers and uniformly fits each asset to the corresponding component slot.
It does not infer exact mounting points or check mechanical fit from geometry.

Without a file, the generated chassis uses color (black, white, silver, grey, red,
pink, blue, or a six-digit hex code) and caseDesign (mesh, solid, glass, compact).
Unspecified finishes default to black unless the product name indicates a color.
Unavailable models fall back to generated geometry. OS selections are text only.
