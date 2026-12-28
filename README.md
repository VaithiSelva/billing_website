# Ledgerly Billing Website

The existing React/Vite billing UI remains in `frontend/`. It saves invoices through a Cloudflare Worker API backed by Cloudflare D1 (SQLite). Invoice PDFs and ZIP files are still generated in the browser by the existing PDF utility; the PDF layout has not been changed.

## What is included

- Server-generated, sequential invoice numbers and permanent invoice/item records in D1.
- Create, list, search, date-filter, view, edit, and delete invoice APIs.
- Server-side pagination (50 invoices per page in the UI; API accepts up to 100).
- Download individual PDFs, all invoices as a ZIP, invoices for a selected date, or the previous day's invoices.
- Password-based workspace accounts with PBKDF2-SHA-256 password hashes. Authenticator-app TOTP is required by default, and TOTP secrets are encrypted at rest. Sessions use random tokens, store only token hashes in D1, and are sent in Secure, HttpOnly cookies.
- Protected dashboard sessions automatically log out after 30 minutes without user activity.
- Invoice and customer create, update, and delete actions provide styled React Toastify feedback.
- Protected API routes, exact-origin CORS checks, and server-side input validation.
- A same-origin `/api/*` proxy in the frontend Worker. This keeps the browser session cookie on the website origin while the API runs on a separate Worker.

The frontend directory was not moved or rebuilt. With no API configured, the app no longer falls back to sample invoices or a hard-coded demo account.

## New files

- `api/wrangler.toml`: Worker settings and D1 binding.
- `api/migrations/0001_create_billing_tables.sql`: invoice, invoice item, invoice-number counter, and session tables/indexes.
- `api/src/index.js`: Worker entry point, CORS policy, route dispatch, and internal-error handling.
- `api/src/routes/auth.js`: login/logout route dispatch.
- `api/src/routes/invoices.js`: invoice, export, and dashboard route dispatch.
- `api/src/controllers/auth.js`: admin credential verification and login/logout cookie handling.
- `api/src/controllers/invoices.js`: request validation and invoice/dashboard API handlers.
- `api/src/middleware/auth.js`: session-cookie parsing and API authorization.
- `api/src/db/invoices.js`: parameterized invoice/item queries, pagination, and response mapping.
- `api/src/db/sessions.js`: random session creation, hashed-token lookup, expiry, and revocation.
- `api/scripts/hash-password.js`: prompts for an admin password without echoing it and prints its PBKDF2 hash.
- `api/.gitignore`: excludes local Worker state, dependencies, and local secret files.
- `frontend/functions/api/[[path]].js`: same-origin proxy from the frontend Worker or Pages to the API Worker.
- `api/package.json` and `api/package-lock.json`: Wrangler scripts and locked Worker tooling dependencies.

The existing frontend API service, Redux slices, routes, invoice pages, and export page were updated to use the API and server sessions. The existing PDF design/generation implementation remains client-side.

## Run locally

Use two terminals.

### 1. Start the API

```powershell
cd api
npm ci
```

For local development, `dev:local` applies migrations to the local D1 database and starts the API Worker on port `8787`. The local frontend proxy connects to this Worker.

To run the API Worker against the production D1 database instead, use this command in the API terminal:

```powershell
npm run dev:live
```

`dev:live` uses the real production database. Writes from the local app will change live billing data.

If you still need to create local admin credentials, run these before starting the API:

```powershell
npm run hash-password
```

The hash command prompts for a password (minimum 12 characters). Create `api/.dev.vars` locally; do not commit it:

```dotenv
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD_HASH="paste-the-hash-printed-above"
```

Then start the Worker:

```powershell
npm run dev:local
```

For local network access, add the frontend origin to `api/.dev.vars`, for example:

```dotenv
FRONTEND_ORIGIN="http://10.32.46.172:5173,http://localhost:5173,http://127.0.0.1:5173"
```

TOTP secrets are encrypted at rest using a stable Worker secret. Generate a key and add it to the untracked `api/.dev.vars` file:

```dotenv
# Generate a key with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
TOTP_ENCRYPTION_KEY=paste-the-generated-key-here
```

For production, set the same secret on the API Worker:

```powershell
npx wrangler secret put TOTP_ENCRYPTION_KEY
```

Keep this key stable: changing it makes all already-enrolled authenticator secrets unreadable. Users are created with a password by an administrator and enroll an authenticator app on their first sign-in by scanning the displayed QR code or entering its setup key manually. Password recovery uses a current authenticator code; accounts that have not enrolled must ask an administrator to set a new password.

On first TOTP enrollment, administrators receive 10 one-time recovery codes. Save them somewhere secure and separate from the phone. Existing administrators can sign in while their authenticator still works, then open **Profile & security** to generate a code set. Codes are stored only as hashes and shown only once; generating a replacement set invalidates the previous set. There is no endpoint to retrieve or resend codes. If an administrator loses their authenticator, **Admin Account Recovery** accepts their email, password, and one unused code, then requires them to enroll a new authenticator.

The local Worker listens at `http://127.0.0.1:8787`. Its D1 data is local Wrangler state and is not your production database.

### 2. Start the frontend

```powershell
cd frontend
npm ci
npm run dev
```

In development, the frontend defaults to `/api`, and the Vite proxy sends `/api/*` to the local Worker. No frontend `.env` file is needed for local development. Open the Vite URL (normally `http://localhost:5173`). Sign in with the email and password configured in `api/.dev.vars`.

For live-D1 testing, stop the local API Worker, run `npm run dev:live` from `api/`, and leave the frontend running with `npm run dev` from `frontend/`.

## Cloudflare deployment

The deployment uses two Workers: `billing-api` with D1, and `billing-website` for the frontend assets and same-origin API proxy. An existing account may reuse its D1 database; a new account must create one first.

1. For the new Cloudflare account, authenticate Wrangler and create the D1 database:

   ```sh
   cd api
   npm ci
   npx wrangler login
   npm run db:create
   ```

   Copy the returned database ID into `database_id` in `api/wrangler.toml`, and replace `D1_DATABASE_ID` in the `[vars]` section with the same ID. Update `FRONTEND_ORIGIN` after the frontend Worker URL is known.

2. Apply every schema migration before the first deploy:

   ```sh
   npm run db:apply:remote
   ```

   The migrations are stored in `api/migrations/` and include the invoice, customer, product, summary, authentication, TOTP, recovery-code, usage, and index schemas. Apply migrations to a new database only once.

3. Keep API Worker secrets configured. `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and `TOTP_ENCRYPTION_KEY` are required for authentication; `CLOUDFLARE_API_TOKEN` enables live analytics on the daily-limit page. Set `FRONTEND_ORIGIN` as a Worker variable. Never put secret values in source or committed files.

4. Deploy the API Worker:

   ```sh
   npm run deploy
   ```

5. Update the frontend API origin in `frontend/wrangler.jsonc` and `frontend/.env.production` to the new API Worker URL. Build and deploy the frontend Worker:

   ```sh
   cd ../frontend
   npm ci
   npm run build
   npx wrangler deploy --config dist/billing_website/wrangler.json
   ```

   The frontend Worker proxies `/api/*` to `BILLING_API_ORIGIN` in `frontend/wrangler.jsonc`. The API Worker allows the configured `FRONTEND_ORIGIN` in `api/wrangler.toml`.

6. Test login, invoice creation, and persistence from the new `billing-website` Worker URL.

## Reset application data before going live

This destructive reset preserves the `users` and `products` rows, all table schemas, and Wrangler's D1 migration history. It deletes invoices and items, customers and summaries, sessions, authentication challenges and audit records, recovery codes, usage records, and reconciliation runs. It sets the next invoice number to the value you provide, using the `SKR-` prefix and seven digits. For example, `5001` starts at `SKR-0005001`. All existing sessions and recovery codes are invalidated.

Back up the production database before resetting it. Resetting invoice numbering can reuse numbers from invoices that were previously issued or exported.

Run these commands from the `api` directory. Apply any pending schema migrations first, then pass the first number you want to use:

```powershell
npm run db:apply:local
npm run db:reset:local -- 5001
```

For the configured live D1 database:

```powershell
npm run db:apply:remote
npm run db:reset:remote -- 5001
```

The reset commands clear data and initialize the invoice counters; they do not drop tables or rewrite migration history. They require a positive starting number and refuse to run without one.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/login` | Sign in with email and password; starts TOTP verification when enabled |
| `POST` | `/login/admin-recovery` | Recover an administrator account with an unused recovery code and restart TOTP setup |
| `POST` | `/login/verify-otp` | Verify authenticator app code or complete first-time TOTP setup |
| `POST` | `/forgot-password` | Reset a password with an authenticator app code |
| `GET` | `/auth/session` | Restore the current login |
| `POST` | `/auth/recovery-codes` | Generate or replace recovery codes after password and TOTP verification (administrator only) |
| `POST` | `/auth/change-password` | Change your password after confirming the current password; signs out other sessions |
| `POST` | `/logout` | Revoke the session |
| `GET` | `/users` | List workspace users (administrator only) |
| `POST` | `/users` | Create a user with an initial password (administrator only) |
| `PATCH` | `/users/:id` | Update a user or set a new password (administrator only) |
| `POST` | `/users/:id/unlock` | Unlock a temporarily locked account (administrator only) |
| `POST` | `/users/:id/totp/reset` | Reset an account's authenticator and invalidate its sessions/recovery codes (administrator only) |
| `POST` | `/bills` | Validate and save an invoice and its items |
| `GET` | `/bills?page=1&limit=50&search=&date=` | Paginated invoice list and filters |
| `GET` | `/bills/:invoiceNumber` | Read one invoice |
| `PUT` | `/bills/:invoiceNumber` | Update an invoice and its items |
| `DELETE` | `/bills/:invoiceNumber` | Delete one invoice |
| `DELETE` | `/bills` | Explicitly delete all invoices |
| `GET` | `/bills/export?page=1&limit=100&date=` | Paginated data used by the PDF ZIP export |
| `GET` | `/dashboard/summary` | Dashboard totals and recent invoices |

Invoice items are stored in a separate table with a foreign key to the invoice. The backend recomputes line amounts and totals rather than trusting client-provided totals. No invoice is deleted automatically.

## Test checklist

After starting the local API and frontend:

1. Sign in, create an invoice, and download its PDF.
2. Reload the page and confirm the invoice is still listed.
3. Sign out, sign in again, and confirm the same invoice remains.
4. Open an invoice, edit it, and verify the updated values and PDF.
5. Search by customer/invoice number and filter by invoice date.
6. Download the selected date, the previous day, and all invoices as ZIP files.
7. Delete one invoice and verify it is gone after reloading.
8. Create more than 50 invoices and confirm list pagination works.

The local Worker/D1 integration was exercised with 101 invoices for export pagination (100 + 1), with no duplicates, and the test records were cleared afterward. A separate 52-invoice run covered list pagination, search/date filters, dashboard summary, single read, update, delete, and logout. Frontend lint/build, dependency audit, Wrangler dry-run, and `git diff --check` also pass.

## Free-tier limits and monitoring

Cloudflare limits can change; confirm current figures in the linked official docs before deployment:

- **Workers Free:** 100,000 requests/day and 10 ms CPU per invocation. Exceeding the daily request quota can return Cloudflare Error 1027; a CPU overrun can return Error 1102. The API does no continuous work and is invoked only by requests.
- **D1 Free:** 5 million rows read/day, 100,000 rows written/day, 500 MB per database, and 5 GB storage across the account. Daily read/write exhaustion makes D1 queries fail until the quota resets at 00:00 UTC. At the per-database storage cap, new writes and schema changes fail; existing records are not automatically deleted.
- **Pages Free:** 500 builds/month (one at a time), 20,000 files per site, and 25 MiB maximum per asset.
- Monitor Worker **Metrics/Logs** and D1 **Metrics > Row Metrics** in the Cloudflare dashboard. The API returns an error rather than showing a successful save if the database is unavailable or a quota has been exceeded. For additional usage, Cloudflare's paid Workers plan is usage-billed; review current pricing before upgrading.
- The authenticated `/daily-limit` page queries Cloudflare's GraphQL Analytics API for account-wide Worker requests and D1 row usage, plus storage for the configured billing database. Configure `ACCOUNT_ID` and `D1_DATABASE_ID` as Worker variables and `CLOUDFLARE_API_TOKEN` as a Worker secret with Analytics Read permission. The displayed database storage is measured against the 500 MiB per-database limit. The overall 5 GiB D1 storage allowance is account-wide and shared across databases. Analytics data may be delayed and is for monitoring, not a billing record. The daily window resets at 00:00 UTC.

Official references: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), and [Pages limits](https://developers.cloudflare.com/pages/platform/limits/).

## Invoice PDF details

The current invoice PDF design is preserved. PDFs use vector text and linework with built-in PDF fonts. Business name, address, and phone shown in PDFs can be edited in `frontend/src/utils/invoiceData.js`.
