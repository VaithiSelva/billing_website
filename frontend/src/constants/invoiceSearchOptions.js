export const INVOICE_SEARCH_OPTIONS = [
  { value: "invoice", label: "Invoice number" },
  { value: "date", label: "Invoice date" },
];

export const ALL_BILL_SEARCH_OPTIONS = [
  { value: "customer", label: "Customer name" },
  ...INVOICE_SEARCH_OPTIONS,
];
