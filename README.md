# Ledgerly Billing Management

A responsive React + Vite billing dashboard with Redux Form, Redux Toolkit, PDF invoice previews, individual PDF downloads, and ZIP exports.

## Run locally

```sh
cd frontend
npm install
npm run dev
```

Demo sign-in:

- Email: `admin@gmail.com`
- Password: `Admin@123`

Create bills with customer details and product rate, weight per bag, and bag count. Line amounts are calculated as `rate × weight × bags`. The generated PDF preview and downloaded invoice use the same PDF file. Downloading all bills creates a ZIP containing one PDF per invoice.

The app allows at most 50 bills at a time. At the limit, download and confirm your archive, then manually remove at least one bill before creating another; existing bills are never cleared automatically. Demo shop details used on invoices can be updated in `frontend/src/utils/invoiceData.js`.

## API configuration

The frontend reads its API origin from `VITE_API_BASE_URL`. Copy `frontend/.env.example` to `frontend/.env.development.local` and set the URL for your development API. For production, set the variable in the deployment environment or `frontend/.env.production.local` before building; Vite exposes `VITE_` variables at build time. These local environment files are ignored by Git. API requests are centralized in `frontend/src/services/api.js` and include cookies for session-based authentication. The expected routes are `POST /login`, `GET /bills`, `POST /bills`, `PUT /bills/:id`, `DELETE /bills/:id`, and `DELETE /bills`. Login accepts a user object or `{ "user": ... }`; bill listing accepts an array or `{ "bills": [...] }`; create/update accept a bill object or `{ "bill": ... }`. Configure credentialed CORS on the API. If the variable is unset, the local demo sign-in and sample bills remain available.

## Invoice PDF output

Invoice PDFs use vector text and linework instead of a page-sized screenshot, keeping text selectable and file sizes small. The invoice layout is monochrome for black-and-white printing and uses built-in PDF fonts without embedding image or font assets. Amounts use the `Rs.` prefix so the currency prints correctly with the compact built-in fonts. Update the business name, address, and phone shown on invoices in `frontend/src/utils/invoiceData.js`. Transport charges are optional and included in the grand total.
