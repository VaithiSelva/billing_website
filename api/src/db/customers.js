export const listCustomers = async (db, { page, limit, search }) => {
  const where = search
    ? "WHERE customers.name LIKE ? OR customers.phone LIKE ? OR customers.address LIKE ?"
    : "";
  const bindings = search ? [`%${search}%`, `%${search}%`, `%${search}%`] : [];
  const count = await db.prepare(`SELECT COUNT(*) AS total FROM customers ${where}`)
    .bind(...bindings).first();
  const rows = await db.prepare(`
    SELECT customers.id, customers.name, customers.phone, customers.address,
           customers.created_at, customers.updated_at,
           COALESCE(customer_summary.total_invoices, 0) AS total_invoices,
           COALESCE(customer_summary.total_purchase_minor, 0) AS total_purchase_minor
    FROM customers
    LEFT JOIN customer_summary ON customer_summary.customer_id = customers.id
    ${where}
    ORDER BY customers.name COLLATE NOCASE, customers.id
    LIMIT ? OFFSET ?
  `).bind(...bindings, limit, (page - 1) * limit).all();
  const total = Number(count?.total) || 0;
  return {
    customers: rows.results || [],
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

export const findCustomerByPhone = async (db, phone) => (
  db.prepare("SELECT id, name, phone, address FROM customers WHERE phone = ?")
    .bind(phone).first()
);

export const createOrUpdateCustomer = async (db, customer) => {
  const existing = await findCustomerByPhone(db, customer.phone);
  if (existing) {
    await db.prepare(`
      UPDATE customers SET name = ?, address = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(customer.name, customer.address, existing.id).run();
    return { ...existing, name: customer.name, address: customer.address };
  }
  const id = crypto.randomUUID();
  await db.prepare(`
    INSERT INTO customers (id, name, phone, address)
    VALUES (?, ?, ?, ?)
  `).bind(id, customer.name, customer.phone, customer.address).run();
  return { id, ...customer };
};

export const getCustomerSummary = async (db, customerId) => {
  const customer = await db.prepare(`
    SELECT id, name, phone, address, created_at, updated_at
    FROM customers WHERE id = ?
  `).bind(customerId).first();
  if (!customer) return null;
  const summary = await db.prepare(`
    SELECT * FROM customer_summary WHERE customer_id = ?
  `).bind(customerId).first();
  return {
    customer,
    summary: summary || {
      customer_id: customerId,
      total_invoices: 0,
      total_purchase_minor: 0,
    },
  };
};

export const updateCustomer = async (db, customerId, customer) => {
  const existing = await db.prepare("SELECT id FROM customers WHERE id = ?").bind(customerId).first();
  if (!existing) return null;
  const duplicate = await db.prepare(
    "SELECT id FROM customers WHERE phone = ? AND id <> ?",
  ).bind(customer.phone, customerId).first();
  if (duplicate) throw new Error("A customer with this mobile number already exists.");
  await db.prepare(`
    UPDATE customers SET name = ?, phone = ?, address = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(customer.name, customer.phone, customer.address, customerId).run();
  await db.prepare(`
    UPDATE invoices SET customer_name = ?, customer_phone = ?, customer_address = ?, updated_at = CURRENT_TIMESTAMP
    WHERE customer_id = ?
  `).bind(customer.name, customer.phone, customer.address, customerId).run();
  return db.prepare(`
    SELECT id, name, phone, address, created_at, updated_at
    FROM customers WHERE id = ?
  `).bind(customerId).first();
};

export const deleteCustomer = async (db, customerId) => {
  const invoice = await db.prepare(
    "SELECT id FROM invoices WHERE customer_id = ? LIMIT 1",
  ).bind(customerId).first();
  if (invoice) throw new Error("Customers with invoices cannot be deleted.");
  const result = await db.prepare("DELETE FROM customers WHERE id = ?").bind(customerId).run();
  return (result.meta?.changes || 0) > 0;
};

