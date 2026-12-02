const invoiceSelect = `
  SELECT id, invoice_number, customer_name, customer_address, customer_phone,
         invoice_date, previous_pending, transport_charge, tax, discount,
         subtotal, current_bill_amount, total_payable, created_at, updated_at
  FROM invoices
`;

const itemSelect = `
  SELECT product_name, weight, bags, quantity, price, amount
  FROM invoice_items WHERE invoice_id = ? ORDER BY position
`;

const mapInvoice = (row, items) => ({
  id: row.invoice_number,
  invoiceNumber: row.invoice_number,
  customerName: row.customer_name,
  customerAddress: row.customer_address,
  customerPhone: row.customer_phone,
  date: row.invoice_date,
  products: items.map((item) => ({
    productName: item.product_name,
    weight: item.weight,
    bags: item.bags,
    quantity: item.quantity,
    price: item.price,
    rate: item.price,
    amount: item.amount,
  })),
  previousPending: row.previous_pending,
  transportCharge: row.transport_charge,
  tax: row.tax,
  discount: row.discount,
  subtotal: row.subtotal,
  currentBillAmount: row.current_bill_amount,
  total: row.current_bill_amount,
  totalPayable: row.total_payable,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const loadItems = async (db, invoiceId) => {
  const result = await db.prepare(itemSelect).bind(invoiceId).all();
  return result.results || [];
};

const mapInvoicesWithItems = async (db, rows) => {
  const itemsByInvoice = new Map(rows.map((row) => [row.id, []]));
  const chunkSize = 100;
  for (let offset = 0; offset < rows.length; offset += chunkSize) {
    const batch = rows.slice(offset, offset + chunkSize);
    const placeholders = batch.map(() => "?").join(", ");
    const items = await db.prepare(`
      SELECT invoice_id, product_name, weight, bags, quantity, price, amount
      FROM invoice_items WHERE invoice_id IN (${placeholders}) ORDER BY invoice_id, position
    `).bind(...batch.map((row) => row.id)).all();
    for (const item of items.results || []) {
      itemsByInvoice.get(item.invoice_id)?.push(item);
    }
  }
  return rows.map((row) => mapInvoice(row, itemsByInvoice.get(row.id) || []));
};

export const getInvoice = async (db, invoiceNumber) => {
  const row = await db.prepare(`${invoiceSelect} WHERE invoice_number = ?`)
    .bind(invoiceNumber).first();
  if (!row) return null;
  return mapInvoice(row, await loadItems(db, row.id));
};

export const listInvoices = async (db, { page, limit, search, date }) => {
  const conditions = [];
  const bindings = [];
  if (search) {
    const pattern = `%${search}%`;
    conditions.push("(invoice_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)");
    bindings.push(pattern, pattern, pattern);
  }
  if (date) {
    conditions.push("invoice_date = ?");
    bindings.push(date);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const count = await db.prepare(`SELECT COUNT(*) AS total FROM invoices ${where}`)
    .bind(...bindings).first();
  const rows = await db.prepare(
    `${invoiceSelect} ${where} ORDER BY invoice_date DESC, id DESC LIMIT ? OFFSET ?`,
  ).bind(...bindings, limit, (page - 1) * limit).all();
  const invoices = await mapInvoicesWithItems(db, rows.results || []);
  const total = Number(count?.total) || 0;
  return {
    bills: invoices,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

export const getInvoiceSummary = async (db) => {
  const summary = await db.prepare(`
    SELECT COUNT(*) AS total,
           COALESCE(SUM(current_bill_amount), 0) AS sales,
           COALESCE(AVG(current_bill_amount), 0) AS average
    FROM invoices
  `).first();
  const recent = await listInvoices(db, { page: 1, limit: 5, search: "", date: "" });
  return {
    totalInvoices: Number(summary?.total) || 0,
    sales: Number(summary?.sales) || 0,
    average: Number(summary?.average) || 0,
    recentBills: recent.bills,
  };
};

export const createInvoice = async (db, bill) => {
  const counter = await db.prepare(
    "UPDATE invoice_counters SET next_value = next_value + 1 WHERE id = 1 RETURNING next_value - 1 AS value",
  ).first();
  if (!counter) throw new Error("Invoice number counter is not initialized.");
  const invoiceNumber = `INV-${String(counter.value).padStart(6, "0")}`;
  const invoiceId = crypto.randomUUID();
  const insertInvoice = db.prepare(`
    INSERT INTO invoices (
      id, invoice_number, customer_name, customer_address, customer_phone, invoice_date,
      previous_pending, transport_charge, tax, discount, subtotal, current_bill_amount, total_payable
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    invoiceId,
    invoiceNumber,
    bill.customerName,
    bill.customerAddress,
    bill.customerPhone,
    bill.date,
    bill.previousPending,
    bill.transportCharge,
    bill.tax,
    bill.discount,
    bill.subtotal,
    bill.currentBillAmount,
    bill.totalPayable,
  );
  const itemStatements = bill.products.map((item, index) => db.prepare(`
    INSERT INTO invoice_items
      (invoice_id, position, product_name, weight, bags, quantity, price, amount)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    invoiceId,
    index,
    item.productName,
    item.weight,
    item.bags,
    item.bags,
    item.price,
    item.amount,
  ));
  await db.batch([insertInvoice, ...itemStatements]);
  return getInvoice(db, invoiceNumber);
};

export const updateInvoice = async (db, invoiceNumber, bill) => {
  const row = await db.prepare("SELECT id FROM invoices WHERE invoice_number = ?")
    .bind(invoiceNumber).first();
  if (!row) return null;
  const statements = [
    db.prepare(`
      UPDATE invoices SET
        customer_name = ?, customer_address = ?, customer_phone = ?, invoice_date = ?,
        previous_pending = ?, transport_charge = ?, tax = ?, discount = ?, subtotal = ?,
        current_bill_amount = ?, total_payable = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
      bill.customerName,
      bill.customerAddress,
      bill.customerPhone,
      bill.date,
      bill.previousPending,
      bill.transportCharge,
      bill.tax,
      bill.discount,
      bill.subtotal,
      bill.currentBillAmount,
      bill.totalPayable,
      row.id,
    ),
    db.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").bind(row.id),
    ...bill.products.map((item, index) => db.prepare(`
      INSERT INTO invoice_items
        (invoice_id, position, product_name, weight, bags, quantity, price, amount)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(row.id, index, item.productName, item.weight, item.bags, item.bags, item.price, item.amount)),
  ];
  await db.batch(statements);
  return getInvoice(db, invoiceNumber);
};

export const removeInvoice = async (db, invoiceNumber) => {
  const result = await db.prepare("DELETE FROM invoices WHERE invoice_number = ?")
    .bind(invoiceNumber).run();
  return (result.meta?.changes || 0) > 0;
};

export const removeAllInvoices = async (db) => {
  await db.prepare("DELETE FROM invoices").run();
};
