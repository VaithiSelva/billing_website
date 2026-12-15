# Existing Application Audit

## Baseline

- The application uses React/Vite, Redux Toolkit, Cloudflare Workers, and Cloudflare D1.
- Authentication is session-cookie based. Sessions are stored as SHA-256 token hashes.
- The backend currently exposes login, logout, invoice CRUD, invoice listing, export-style pagination, and dashboard summary routes.
- The database currently contains invoices, invoice items, one invoice counter, and sessions.
- Money and weights are stored as JavaScript/SQLite REAL values.
- Dashboard summary is calculated with D1 aggregate queries and a recent-invoice scan on every request.
- Invoice search uses leading wildcard `LIKE` expressions, with no dedicated customer or product tables.
- Invoice updates use a D1 batch and can be atomic, but summary tables are absent.
- Invoice deletion does not maintain any summary state because no summary state currently exists.
- The current frontend groups many unrelated files in flat components/pages directories and uses bill terminology instead of feature-oriented invoice folders.

## Existing Functionality to Preserve

- Administrator login and logout.
- Invoice create, edit, view, list, delete, and delete-all workflows.
- Server-side list pagination and date/search filtering.
- Individual invoice PDF download and bulk PDF generation.
- Dashboard totals, recent bills, and protected routes.
- Existing invoice numbers and the persistent non-reused invoice sequence.

## Risks and Gaps

- Invoice numbers are generated through a counter update, but counter increments are not coupled to invoice insertion by the same summary transaction.
- Repeated dashboard aggregation scans the full invoice table and loads recent items.
- Invoice customer data is duplicated on every invoice.
- Product names are duplicated on every invoice item instead of referencing product masters.
- The frontend has no customer management API or page.
- The current layout has no reusable page-specific feature structure.
- The five-product set is not guaranteed in the database.
- Some CSS and utility files are large, while all React components should remain at or below 200 lines.

## Implementation Plan

1. Preserve the clean git baseline with a pre-rebuild branch.
2. Add customer, product, dashboard summary, customer summary, and invoice-sequence support without removing existing tables.
3. Add integer minor-currency columns for new summary data and customer/item foreign keys.
4. Seed exactly five products and reconcile existing invoices into customer records.
5. Move invoice mutations and dashboard reads behind transactional D1 batch operations and summary updates.
6. Add customer and product APIs with server-side pagination/search.
7. Reorganize React code under `actions`, `components/Common`, `components/Layout`, feature `pages`, `services`, `hooks`, `helpers`, and `constants`.
8. Add customer selection/create support, five-product invoice rows, summary cards, and lightweight dashboard API reads.
9. Reconcile summaries from source invoice records before removing compatibility paths.
10. Run frontend build/lint, API migration checks, and focused local CRUD verification.

## Rebuild Status

- The local D1 migrations for customers, products, summary tables, sequences, usage counters, and indexes apply successfully.
- Frontend production build and lint pass after feature-folder migration.
- No React component exceeds 200 lines.
- Download-all and bulk ZIP functionality are removed.
- Individual invoice PDF and Today Sales PDF generation are browser-side and use no permanent PDF storage.
- The Daily Limit page clearly separates application counters from unavailable authenticated Cloudflare analytics.
- Production D1 migrations and remote schema verification remain pending to avoid altering deployed production data without an explicit backup/export.
- 1,000/10,000/50,000/100,000 load tests and actual storage usage were not performed in this environment because they require a separate Cloudflare test database and approved test credentials.
