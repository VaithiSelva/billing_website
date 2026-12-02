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

The app allows at most 50 bills at a time. At the limit, download and confirm your archive, then manually remove at least one bill before creating another; existing bills are never cleared automatically. Demo shop details used on invoices can be updated in `frontend/src/utils/invoicePdf.js`.
