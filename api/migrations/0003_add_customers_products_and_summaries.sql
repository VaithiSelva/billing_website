CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(phone)
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

INSERT OR IGNORE INTO products (id, name, sort_order) VALUES
  (1, 'Product 1', 1),
  (2, 'Product 2', 2),
  (3, 'Product 3', 3),
  (4, 'Product 4', 4),
  (5, 'Product 5', 5);

CREATE TABLE IF NOT EXISTS dashboard_summary (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  total_invoices INTEGER NOT NULL DEFAULT 0,
  total_sales_minor INTEGER NOT NULL DEFAULT 0,
  product1_weight REAL NOT NULL DEFAULT 0,
  product1_amount_minor INTEGER NOT NULL DEFAULT 0,
  product2_weight REAL NOT NULL DEFAULT 0,
  product2_amount_minor INTEGER NOT NULL DEFAULT 0,
  product3_weight REAL NOT NULL DEFAULT 0,
  product3_amount_minor INTEGER NOT NULL DEFAULT 0,
  product4_weight REAL NOT NULL DEFAULT 0,
  product4_amount_minor INTEGER NOT NULL DEFAULT 0,
  product5_weight REAL NOT NULL DEFAULT 0,
  product5_amount_minor INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO dashboard_summary (id) VALUES (1);

CREATE TABLE IF NOT EXISTS customer_summary (
  customer_id TEXT PRIMARY KEY NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  total_invoices INTEGER NOT NULL DEFAULT 0,
  total_purchase_minor INTEGER NOT NULL DEFAULT 0,
  product1_weight REAL NOT NULL DEFAULT 0,
  product1_amount_minor INTEGER NOT NULL DEFAULT 0,
  product2_weight REAL NOT NULL DEFAULT 0,
  product2_amount_minor INTEGER NOT NULL DEFAULT 0,
  product3_weight REAL NOT NULL DEFAULT 0,
  product3_amount_minor INTEGER NOT NULL DEFAULT 0,
  product4_weight REAL NOT NULL DEFAULT 0,
  product4_amount_minor INTEGER NOT NULL DEFAULT 0,
  product5_weight REAL NOT NULL DEFAULT 0,
  product5_amount_minor INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE invoices ADD COLUMN customer_id TEXT REFERENCES customers(id);
ALTER TABLE invoice_items ADD COLUMN product_id INTEGER REFERENCES products(id);

CREATE INDEX IF NOT EXISTS customers_name_phone_idx ON customers(name, phone);
CREATE INDEX IF NOT EXISTS invoices_customer_id_idx ON invoices(customer_id);
CREATE INDEX IF NOT EXISTS invoice_items_product_id_idx ON invoice_items(product_id);

INSERT OR IGNORE INTO customers (id, name, phone, address)
SELECT lower(hex(randomblob(16))), customer_name, customer_phone, customer_address
FROM invoices
GROUP BY customer_phone;

UPDATE invoices
SET customer_id = (
  SELECT customers.id
  FROM customers
  WHERE customers.phone = invoices.customer_phone
  LIMIT 1
)
WHERE customer_id IS NULL;

UPDATE invoice_items
SET product_id = (
  SELECT products.id
  FROM products
  WHERE lower(trim(products.name)) = lower(trim(invoice_items.product_name))
  LIMIT 1
)
WHERE product_id IS NULL;

UPDATE dashboard_summary
SET total_invoices = (SELECT COUNT(*) FROM invoices),
    total_sales_minor = (
      SELECT CAST(ROUND(COALESCE(SUM(current_bill_amount), 0) * 100) AS INTEGER)
      FROM invoices
    ),
    product1_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 1),
    product1_amount_minor = (
      SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
      FROM invoice_items WHERE product_id = 1
    ),
    product2_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 2),
    product2_amount_minor = (
      SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
      FROM invoice_items WHERE product_id = 2
    ),
    product3_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 3),
    product3_amount_minor = (
      SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
      FROM invoice_items WHERE product_id = 3
    ),
    product4_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 4),
    product4_amount_minor = (
      SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
      FROM invoice_items WHERE product_id = 4
    ),
    product5_weight = (SELECT COALESCE(SUM(weight), 0) FROM invoice_items WHERE product_id = 5),
    product5_amount_minor = (
      SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
      FROM invoice_items WHERE product_id = 5
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE id = 1;

DELETE FROM customer_summary;

INSERT INTO customer_summary (
  customer_id, total_invoices, total_purchase_minor,
  product1_weight, product1_amount_minor,
  product2_weight, product2_amount_minor,
  product3_weight, product3_amount_minor,
  product4_weight, product4_amount_minor,
  product5_weight, product5_amount_minor,
  updated_at
)
SELECT
  customers.id,
  (SELECT COUNT(*) FROM invoices WHERE invoices.customer_id = customers.id),
  (
    SELECT CAST(ROUND(COALESCE(SUM(current_bill_amount), 0) * 100) AS INTEGER)
    FROM invoices WHERE invoices.customer_id = customers.id
  ),
  (SELECT COALESCE(SUM(weight), 0) FROM invoice_items
   JOIN invoices ON invoices.id = invoice_items.invoice_id
   WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 1),
  (
    SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
    FROM invoice_items JOIN invoices ON invoices.id = invoice_items.invoice_id
    WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 1
  ),
  (SELECT COALESCE(SUM(weight), 0) FROM invoice_items
   JOIN invoices ON invoices.id = invoice_items.invoice_id
   WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 2),
  (
    SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
    FROM invoice_items JOIN invoices ON invoices.id = invoice_items.invoice_id
    WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 2
  ),
  (SELECT COALESCE(SUM(weight), 0) FROM invoice_items
   JOIN invoices ON invoices.id = invoice_items.invoice_id
   WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 3),
  (
    SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
    FROM invoice_items JOIN invoices ON invoices.id = invoice_items.invoice_id
    WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 3
  ),
  (SELECT COALESCE(SUM(weight), 0) FROM invoice_items
   JOIN invoices ON invoices.id = invoice_items.invoice_id
   WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 4),
  (
    SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
    FROM invoice_items JOIN invoices ON invoices.id = invoice_items.invoice_id
    WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 4
  ),
  (SELECT COALESCE(SUM(weight), 0) FROM invoice_items
   JOIN invoices ON invoices.id = invoice_items.invoice_id
   WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 5),
  (
    SELECT CAST(ROUND(COALESCE(SUM(amount), 0) * 100) AS INTEGER)
    FROM invoice_items JOIN invoices ON invoices.id = invoice_items.invoice_id
    WHERE invoices.customer_id = customers.id AND invoice_items.product_id = 5
  ),
  CURRENT_TIMESTAMP
FROM customers;
