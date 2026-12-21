import { getInvoiceProductDetails } from "./invoiceData";

export const formatCurrency = (amount) =>
  `Rs. ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0)}`;

export const formatDate = (date, locale = "en-US") => {
  if (!date) return "—";
  return new Intl.DateTimeFormat(locale, {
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
