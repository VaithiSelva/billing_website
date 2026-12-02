import { getInvoiceProductDetails } from "./invoiceData";

export const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(amount) || 0);

export const formatDate = (date) => {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
};

export const getBillTotal = (bill) =>
  bill.products.reduce(
    (total, product) => total + getInvoiceProductDetails(product).amount,
    0,
  );
