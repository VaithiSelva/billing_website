export const minorAmount = (amount) => Math.round((Number(amount) || 0) * 100);

const productTotals = (products) => {
  const totals = Array.from({ length: 5 }, () => ({ weight: 0, amountMinor: 0 }));
  for (const product of products || []) {
    const id = Number(product.productId);
    if (id >= 1 && id <= 5) {
      totals[id - 1].weight += Number(product.weight) || 0;
      totals[id - 1].amountMinor += minorAmount(product.amount);
    }
  }
  return totals;
};

export const buildSummaryStatements = (db, {
  customerId,
  invoiceAmountMinor,
  products,
  direction = 1,
}) => {
  const totals = productTotals(products);
  const dashboard = db.prepare(`
    UPDATE dashboard_summary SET
      total_invoices = MAX(0, total_invoices + ?),
      total_sales_minor = MAX(0, total_sales_minor + ?),
      product1_weight = MAX(0, product1_weight + ?),
      product1_amount_minor = MAX(0, product1_amount_minor + ?),
      product2_weight = MAX(0, product2_weight + ?),
      product2_amount_minor = MAX(0, product2_amount_minor + ?),
      product3_weight = MAX(0, product3_weight + ?),
      product3_amount_minor = MAX(0, product3_amount_minor + ?),
      product4_weight = MAX(0, product4_weight + ?),
      product4_amount_minor = MAX(0, product4_amount_minor + ?),
      product5_weight = MAX(0, product5_weight + ?),
      product5_amount_minor = MAX(0, product5_amount_minor + ?),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = 1
  `).bind(
    direction,
    direction * invoiceAmountMinor,
    direction * totals[0].weight,
    direction * totals[0].amountMinor,
    direction * totals[1].weight,
    direction * totals[1].amountMinor,
    direction * totals[2].weight,
    direction * totals[2].amountMinor,
    direction * totals[3].weight,
    direction * totals[3].amountMinor,
    direction * totals[4].weight,
    direction * totals[4].amountMinor,
  );
  const customer = db.prepare(`
    INSERT INTO customer_summary (
      customer_id, total_invoices, total_purchase_minor,
      product1_weight, product1_amount_minor,
      product2_weight, product2_amount_minor,
      product3_weight, product3_amount_minor,
      product4_weight, product4_amount_minor,
      product5_weight, product5_amount_minor
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(customer_id) DO UPDATE SET
      total_invoices = MAX(0, customer_summary.total_invoices + excluded.total_invoices),
      total_purchase_minor = MAX(0, customer_summary.total_purchase_minor + excluded.total_purchase_minor),
      product1_weight = MAX(0, customer_summary.product1_weight + excluded.product1_weight),
      product1_amount_minor = MAX(0, customer_summary.product1_amount_minor + excluded.product1_amount_minor),
      product2_weight = MAX(0, customer_summary.product2_weight + excluded.product2_weight),
      product2_amount_minor = MAX(0, customer_summary.product2_amount_minor + excluded.product2_amount_minor),
      product3_weight = MAX(0, customer_summary.product3_weight + excluded.product3_weight),
      product3_amount_minor = MAX(0, customer_summary.product3_amount_minor + excluded.product3_amount_minor),
      product4_weight = MAX(0, customer_summary.product4_weight + excluded.product4_weight),
      product4_amount_minor = MAX(0, customer_summary.product4_amount_minor + excluded.product4_amount_minor),
      product5_weight = MAX(0, customer_summary.product5_weight + excluded.product5_weight),
      product5_amount_minor = MAX(0, customer_summary.product5_amount_minor + excluded.product5_amount_minor),
      updated_at = CURRENT_TIMESTAMP
  `).bind(
    customerId,
    direction,
    direction * invoiceAmountMinor,
    direction * totals[0].weight,
    direction * totals[0].amountMinor,
    direction * totals[1].weight,
    direction * totals[1].amountMinor,
    direction * totals[2].weight,
    direction * totals[2].amountMinor,
    direction * totals[3].weight,
    direction * totals[3].amountMinor,
    direction * totals[4].weight,
    direction * totals[4].amountMinor,
  );
  return [dashboard, customer];
};
