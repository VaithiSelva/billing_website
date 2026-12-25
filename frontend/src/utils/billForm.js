import { SubmissionError } from "redux-form";

const getLocalDateValue = (date = new Date()) => (
  new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
);

export const initialBillValues = {
  date: getLocalDateValue(),
  previousPending: 0,
  transportCharge: 0,
  products: [{ productId: "", weight: 1, bags: 1, price: "" }],
};

export const getBillFormValues = (bill) => ({
  ...bill,
  customerAddress: bill.customerAddress || "",
  previousPending: Number(bill.previousPending) || 0,
  transportCharge: Number(bill.transportCharge) || 0,
  products: (bill.products || []).map((product) => ({
    ...product,
    productId: product.productId == null
      ? (product.productName ? "historical" : "")
      : String(product.productId),
    weight: product.weight ?? 1,
    bags: product.bags ?? product.quantity ?? 1,
    price: product.price ?? product.rate ?? 0,
  })),
});

export const buildBillPayload = (values, existingBill = {}) => {
  const products = values.products.map((product) => {
    const weight = Number(product.weight);
    const bags = Number(product.bags);
    const rate = Number(product.price);
      const productId = Number(product.productId);
      const isHistoricalProduct = product.productId === "historical";
    return {
        productId: Number.isSafeInteger(productId) && productId > 0 ? productId : null,
        ...(isHistoricalProduct ? { productName: product.productName } : {}),
      price: rate,
      rate,
      weight,
      bags,
      amount: rate * weight,
    };
  });
  const subtotal = products.reduce((sum, product) => sum + product.amount, 0);
  const tax = Number(existingBill.tax) || 0;
  const discount = Number(existingBill.discount) || 0;
  const previousPending = Number(values.previousPending) || 0;
  const transportCharge = Number(values.transportCharge) || 0;
  const currentBillAmount = subtotal + tax - discount;

  return {
    ...existingBill,
    customerName: values.customerName.trim(),
    customerAddress: values.customerAddress.trim(),
    customerPhone: values.customerPhone.trim(),
    date: values.date,
    products,
    previousPending,
    transportCharge,
    currentBillAmount,
    totalPayable: currentBillAmount + previousPending + transportCharge,
    subtotal,
    total: currentBillAmount,
  };
};

export const submitBillForm = async (values, existingBill, onSave) => {
  try {
    await onSave(buildBillPayload(values, existingBill));
  } catch (requestError) {
    throw new SubmissionError({
      _error: requestError instanceof Error ? requestError.message : String(requestError),
    });
  }
};
