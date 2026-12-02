export const invoiceShop = {
  name: "Ledgerly Trading Co.",
  address: "Business address not configured",
  owner: "Business owner",
  mobile: "Business phone not configured",
};

export const getInvoiceProductDetails = (product) => {
  const legacy = product.weight == null && product.bags == null;
  const rate = Number(product.rate ?? product.price) || 0;
  const weight = Number(product.weight) || 1;
  const bags = Number(product.bags ?? product.quantity) || 1;
  const amount = product.amount == null
    ? (legacy ? rate * bags : rate * weight * bags)
    : Number(product.amount) || 0;

  return { rate, weight, bags, amount };
};

export const getInvoiceTotals = (bill) => {
  const previous = Number(bill.previousPending) || 0;
  const current = Number(bill.currentBillAmount ?? bill.total) || 0;
  const transport = Number(bill.transportCharge) || 0;

  return {
    previous,
    current,
    transport,
    payable: bill.totalPayable == null
      ? previous + current + transport
      : Number(bill.totalPayable) || 0,
  };
};
