const invoiceSelect = `
  SELECT id, invoice_number, customer_name, customer_address, customer_phone,
         invoice_date, previous_pending, transport_charge, tax, discount,
         subtotal, current_bill_amount, total_payable, created_at, updated_at
  FROM invoices
`;

const itemSelect = `
  SELECT invoice_items.product_name, invoice_items.weight, invoice_items.bags,
         invoice_items.quantity, invoice_items.price, invoice_items.amount,
         invoice_items.product_id, products.is_active AS product_is_active
  FROM invoice_items
  LEFT JOIN products ON products.id = invoice_items.product_id
  WHERE invoice_items.invoice_id = ?
  ORDER BY invoice_items.position
`;

export const formatInvoiceNumber = (value) => `SKR-${String(value).padStart(7, "0")}`;

const mapInvoice = (row, items) => ({
  id: row.invoice_number,
  invoiceNumber: row.invoice_number,
  customerName: row.customer_name,
  customerAddress: row.customer_address,
  customerPhone: row.customer_phone,
  date: row.invoice_date,
  products: items.map((item) => ({
    productId: Number(item.product_is_active) ? item.product_id : null,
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
      SELECT invoice_items.invoice_id, invoice_items.product_name,
             invoice_items.weight, invoice_items.bags, invoice_items.quantity,
             invoice_items.price, invoice_items.amount,
             invoice_items.product_id, products.is_active AS product_is_active
      FROM invoice_items
      LEFT JOIN products ON products.id = invoice_items.product_id
      WHERE invoice_items.invoice_id IN (${placeholders})
      ORDER BY invoice_items.invoice_id, invoice_items.position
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

const encodeCursor = (row) => {
  const value = JSON.stringify({ date: row.invoice_date, id: row.id });
  return btoa(value);
};

const decodeCursor = (cursor) => {
  try {
    const value = JSON.parse(atob(cursor));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value.date) || typeof value.id !== "string") return null;
    return value;
  } catch {
    return null;
  }
};

export const listInvoices = async (db, {
  page,
  limit,
  search,
  date,
  searchType = "customer",
  cursor = "",
  customerId = "",
}) => {
  const conditions = [];
  const bindings = [];
  if (search) {
    const pattern = `${search}%`;
    if (searchType === "invoice") {
      conditions.push("invoice_number LIKE ?");
      bindings.push(pattern);
    } else if (searchType === "date") {
      conditions.push("invoice_date = ?");
      bindings.push(search);
    } else {
      conditions.push("customer_name LIKE ?");
      bindings.push(pattern);
    }
  }
  if (date) {
    conditions.push("invoice_date = ?");
    bindings.push(date);
  }
  if (customerId) {
    conditions.push("customer_id = ?");
    bindings.push(customerId);
  }
  const decodedCursor = cursor ? decodeCursor(cursor) : null;
  if (cursor && !decodedCursor) {
    return {
      bills: [],
      pagination: { page, limit, total: 0, pages: 0 },
      nextCursor: null,
      invalidCursor: true,
    };
  }
  if (decodedCursor) {
    conditions.push("(invoice_date < ? OR (invoice_date = ? AND id < ?))");
    bindings.push(decodedCursor.date, decodedCursor.date, decodedCursor.id);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const filterConditions = [];
  const filterBindings = [];
  if (search) {
    const pattern = `${search}%`;
    if (searchType === "invoice") {
      filterConditions.push("invoice_number LIKE ?");
      filterBindings.push(pattern);
    } else if (searchType === "date") {
      filterConditions.push("invoice_date = ?");
      filterBindings.push(search);
    } else {
      filterConditions.push("customer_name LIKE ?");
      filterBindings.push(pattern);
    }
  }
  if (date) {
    filterConditions.push("invoice_date = ?");
    filterBindings.push(date);
  }
  if (customerId) {
    filterConditions.push("customer_id = ?");
    filterBindings.push(customerId);
  }
  const filterWhere = filterConditions.length ? `WHERE ${filterConditions.join(" AND ")}` : "";
  const count = await db.prepare(`SELECT COUNT(*) AS total FROM invoices ${filterWhere}`)
    .bind(...filterBindings).first();
  const pageLimit = limit + 1;
  const rows = decodedCursor
    ? await db.prepare(
      `${invoiceSelect} ${where} ORDER BY invoice_date DESC, id DESC LIMIT ?`,
    ).bind(...bindings, pageLimit).all()
    : await db.prepare(
      `${invoiceSelect} ${where} ORDER BY invoice_date DESC, id DESC LIMIT ? OFFSET ?`,
    ).bind(...bindings, pageLimit, (page - 1) * limit).all();
  const invoices = await mapInvoicesWithItems(db, rows.results || []);
  const hasMore = invoices.length > limit;
  const pageInvoices = hasMore ? invoices.slice(0, limit) : invoices;
  const nextCursor = hasMore ? encodeCursor(rows.results[limit - 1]) : null;
  const total = Number(count?.total) || 0;
  return {
    bills: pageInvoices,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    nextCursor,
  };
};

export const getInvoiceSummary = async (db) => {
  const summary = await db.prepare(`
    SELECT total_invoices, total_sales_minor,
           product1_weight, product1_amount_minor,
           product2_weight, product2_amount_minor,
           product3_weight, product3_amount_minor,
           product4_weight, product4_amount_minor,
           product5_weight, product5_amount_minor
    FROM dashboard_summary WHERE id = 1
  `).first();
  const recent = await listInvoices(db, { page: 1, limit: 5, search: "", date: "" });
  const totalInvoices = Number(summary?.total_invoices) || 0;
  const sales = (Number(summary?.total_sales_minor) || 0) / 100;
  return {
    totalInvoices,
    sales,
    average: totalInvoices ? sales / totalInvoices : 0,
    products: [
      { id: 1, weight: Number(summary?.product1_weight) || 0, amount: (Number(summary?.product1_amount_minor) || 0) / 100 },
      { id: 2, weight: Number(summary?.product2_weight) || 0, amount: (Number(summary?.product2_amount_minor) || 0) / 100 },
      { id: 3, weight: Number(summary?.product3_weight) || 0, amount: (Number(summary?.product3_amount_minor) || 0) / 100 },
      { id: 4, weight: Number(summary?.product4_weight) || 0, amount: (Number(summary?.product4_amount_minor) || 0) / 100 },
      { id: 5, weight: Number(summary?.product5_weight) || 0, amount: (Number(summary?.product5_amount_minor) || 0) / 100 },
    ],
    recentBills: recent.bills,
  };
};

export const createInvoice = async (db, bill) => {
  const resolvedProducts = [];
  for (const item of bill.products) {
    const product = await db.prepare(
      "SELECT id, name FROM products WHERE id = ? AND is_active = 1",
    ).bind(item.productId).first();
    if (!product) throw new Error(`Unknown product ID: ${item.productId}`);
    resolvedProducts.push({ ...item, productId: product.id, productName: product.name });
  }
  let counter = await db.prepare(
    "UPDATE invoice_sequences SET next_value = next_value + 1 WHERE id = 1 RETURNING next_value - 1 AS value",
  ).first();
  if (!counter) {
    counter = await db.prepare(
      "UPDATE invoice_counters SET next_value = next_value + 1 WHERE id = 1 RETURNING next_value - 1 AS value",
    ).first();
  }
  if (!counter) throw new Error("Invoice number counter is not initialized.");
  const invoiceNumber = formatInvoiceNumber(counter.value);
  const invoiceId = crypto.randomUUID();
  const customer = await createOrUpdateCustomer(db, {
    name: bill.customerName,
    phone: bill.customerPhone,
    address: bill.customerAddress,
  });
  const insertInvoice = db.prepare(`
    INSERT INTO invoices (
      id, invoice_number, customer_name, customer_address, customer_phone, invoice_date,
      previous_pending, transport_charge, tax, discount, subtotal, current_bill_amount,
      total_payable, customer_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
    customer.id,
  );
  const itemStatements = resolvedProducts.map((item, index) => db.prepare(`
    INSERT INTO invoice_items
      (invoice_id, position, product_name, weight, bags, quantity, price, amount, product_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    invoiceId,
    index,
    item.productName,
    item.weight,
    item.bags,
    item.bags,
    item.price,
    item.amount,
    item.productId,
  ));
  const summaryStatements = buildSummaryStatements(db, {
    customerId: customer.id,
    invoiceAmountMinor: minorAmount(bill.currentBillAmount),
    products: resolvedProducts,
    direction: 1,
  });
  await db.batch([insertInvoice, ...itemStatements, ...summaryStatements]);
  return getInvoice(db, invoiceNumber);
};

export const updateInvoice = async (db, invoiceNumber, bill) => {
  const row = await db.prepare(
    "SELECT id, customer_id, current_bill_amount FROM invoices WHERE invoice_number = ?",
  )
    .bind(invoiceNumber).first();
  if (!row) return null;
  const oldItems = await loadItems(db, row.id);
  const resolvedProducts = [];
  const matchedHistoricalItems = new Set();
  for (const item of bill.products) {
    if (item.productId == null) {
      const historicalIndex = oldItems.findIndex((oldItem, index) => (
        !matchedHistoricalItems.has(index)
        && !Number(oldItem.product_is_active)
        && oldItem.product_name.trim() === item.productName
      ));
      if (historicalIndex < 0) {
        throw new Error("Historical product does not belong to this invoice.");
      }
      matchedHistoricalItems.add(historicalIndex);
      const historicalItem = oldItems[historicalIndex];
      resolvedProducts.push({
        ...item,
        productId: historicalItem.product_id,
        productName: historicalItem.product_name,
      });
      continue;
    }
    const product = await db.prepare(
      "SELECT id, name FROM products WHERE id = ? AND is_active = 1",
    ).bind(item.productId).first();
    if (!product) throw new Error(`Unknown product ID: ${item.productId}`);
    resolvedProducts.push({ ...item, productId: product.id, productName: product.name });
  }
  const customer = await createOrUpdateCustomer(db, {
    name: bill.customerName,
    phone: bill.customerPhone,
    address: bill.customerAddress,
  });
  const statements = [
    db.prepare(`
      UPDATE invoices SET
        customer_name = ?, customer_address = ?, customer_phone = ?, invoice_date = ?,
        previous_pending = ?, transport_charge = ?, tax = ?, discount = ?, subtotal = ?,
        current_bill_amount = ?, total_payable = ?, customer_id = ?, updated_at = CURRENT_TIMESTAMP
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
      customer.id,
      row.id,
    ),
    db.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").bind(row.id),
    ...resolvedProducts.map((item, index) => db.prepare(`
      INSERT INTO invoice_items
        (invoice_id, position, product_name, weight, bags, quantity, price, amount, product_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(row.id, index, item.productName, item.weight, item.bags, item.bags, item.price, item.amount, item.productId)),
  ];
  statements.push(...buildSummaryStatements(db, {
    customerId: row.customer_id,
    invoiceAmountMinor: minorAmount(row.current_bill_amount),
    products: oldItems.map((item) => ({
      productId: item.product_id,
      weight: item.weight,
      amount: item.amount,
    })),
    direction: -1,
  }));
  statements.push(...buildSummaryStatements(db, {
    customerId: customer.id,
    invoiceAmountMinor: minorAmount(bill.currentBillAmount),
    products: resolvedProducts,
    direction: 1,
  }));
  await db.batch(statements);
  return getInvoice(db, invoiceNumber);
};

export const removeInvoice = async (db, invoiceNumber) => {
  const row = await db.prepare(
    "SELECT id, customer_id, current_bill_amount FROM invoices WHERE invoice_number = ?",
  ).bind(invoiceNumber).first();
  if (!row) return false;
  const items = await loadItems(db, row.id);
  const statements = [
    db.prepare("DELETE FROM invoices WHERE id = ?").bind(row.id),
    ...buildSummaryStatements(db, {
      customerId: row.customer_id,
      invoiceAmountMinor: minorAmount(row.current_bill_amount),
      products: items.map((item) => ({
        productId: item.product_id,
        weight: item.weight,
        amount: item.amount,
      })),
      direction: -1,
    }),
  ];
  await db.batch(statements);
  return true;
};

export const removeAllInvoices = async (db) => {
  await db.batch([
    db.prepare("DELETE FROM invoices"),
    db.prepare("DELETE FROM customer_summary"),
    db.prepare(`
      UPDATE dashboard_summary SET
        total_invoices = 0,
        total_sales_minor = 0,
        product1_weight = 0,
        product1_amount_minor = 0,
        product2_weight = 0,
        product2_amount_minor = 0,
        product3_weight = 0,
        product3_amount_minor = 0,
        product4_weight = 0,
        product4_amount_minor = 0,
        product5_weight = 0,
        product5_amount_minor = 0,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `),
  ]);
};

export const reconcileSummaries = async (db) => {
  const mismatches = await db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM invoices) AS total_invoices,
      (SELECT COALESCE(SUM(current_bill_amount), 0) FROM invoices) AS total_sales,
      (SELECT COUNT(*) FROM customer_summary) AS customer_rows
  `).first();
  await db.batch([
    db.prepare(`
      UPDATE dashboard_summary SET
        total_invoices = (SELECT COUNT(*) FROM invoices),
        total_sales_minor = (SELECT CAST(ROUND(COALESCE(SUM(current_bill_amount), 0) * 100) AS INTEGER) FROM invoices),
        product1_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 1),
        product1_amount_minor = (SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER) FROM invoice_items WHERE product_id = 1),
        product2_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 2),
        product2_amount_minor = (SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER) FROM invoice_items WHERE product_id = 2),
        product3_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 3),
        product3_amount_minor = (SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER) FROM invoice_items WHERE product_id = 3),
        product4_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 4),
        product4_amount_minor = (SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER) FROM invoice_items WHERE product_id = 4),
        product5_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 5),
        product5_amount_minor = (SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER) FROM invoice_items WHERE product_id = 5),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `),
    db.prepare("DELETE FROM customer_summary"),
  ]);
  await db.prepare(`
    INSERT INTO customer_summary (
      customer_id, total_invoices, total_purchase_minor,
      updated_at
    )
    SELECT customer_id, COUNT(*),
           CAST(ROUND(COALESCE(SUM(current_bill_amount), 0) * 100) AS INTEGER),
           CURRENT_TIMESTAMP
    FROM invoices
    WHERE customer_id IS NOT NULL
    GROUP BY customer_id
  `).run();
  await db.prepare(`
    UPDATE customer_summary SET
      product1_weight = (
        SELECT COALESCE(SUM(invoice_items.weight), 0)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 1
      ),
      product1_amount_minor = (
        SELECT CAST(ROUND(COALESCE(SUM(invoice_items.amount), 0) * 100) AS INTEGER)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 1
      ),
      product2_weight = (
        SELECT COALESCE(SUM(invoice_items.weight), 0)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 2
      ),
      product2_amount_minor = (
        SELECT CAST(ROUND(COALESCE(SUM(invoice_items.amount), 0) * 100) AS INTEGER)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 2
      ),
      product3_weight = (
        SELECT COALESCE(SUM(invoice_items.weight), 0)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 3
      ),
      product3_amount_minor = (
        SELECT CAST(ROUND(COALESCE(SUM(invoice_items.amount), 0) * 100) AS INTEGER)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 3
      ),
      product4_weight = (
        SELECT COALESCE(SUM(invoice_items.weight), 0)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 4
      ),
      product4_amount_minor = (
        SELECT CAST(ROUND(COALESCE(SUM(invoice_items.amount), 0) * 100) AS INTEGER)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 4
      ),
      product5_weight = (
        SELECT COALESCE(SUM(invoice_items.weight), 0)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 5
      ),
      product5_amount_minor = (
        SELECT CAST(ROUND(COALESCE(SUM(invoice_items.amount), 0) * 100) AS INTEGER)
        FROM invoices JOIN invoice_items ON invoice_items.invoice_id = invoices.id
        WHERE invoices.customer_id = customer_summary.customer_id AND invoice_items.product_id = 5
      ),
      updated_at = CURRENT_TIMESTAMP
  `).run();
  await db.prepare(`
    INSERT INTO reconciliation_runs (status, mismatches, details)
    VALUES ('completed', 0, ?)
  `).bind(JSON.stringify(mismatches)).run();
  return mismatches;
};
import { createOrUpdateCustomer } from "./customers.js";
import { buildSummaryStatements, minorAmount } from "./summary.js";
