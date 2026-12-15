-- LOCAL D1 TEST DATA ONLY. Execute with wrangler d1 execute --local.
-- Adds 100 synthetic customers, five invoices per customer, and 1-5 items per invoice.
-- Stable test identifiers plus INSERT OR IGNORE make reruns safe after partial execution.
-- D1's SQL execute command rejects explicit BEGIN/COMMIT; this file is recoverable instead.

WITH RECURSIVE customer_numbers(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM customer_numbers WHERE n < 100
)
INSERT OR IGNORE INTO customers (
  id, name, phone, address, email, created_at, updated_at
)
SELECT
  printf('local-test-customer-%03d', n),
  printf('Local Test Customer %03d', n),
  printf('%010d', 9000000000 + n),
  printf('Synthetic Test Address %03d, Tenkasi QA', n),
  printf('customer%03d@local-test.example.test', n),
  datetime(date('now', printf('-%d days', 30 + n))),
  datetime(date('now', printf('-%d days', 30 + n)))
FROM customer_numbers;

WITH RECURSIVE invoice_numbers(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM invoice_numbers WHERE n < 500
),
line_numbers(position) AS (
  SELECT 1
  UNION ALL
  SELECT position + 1 FROM line_numbers WHERE position < 5
),
invoice_rows AS (
  SELECT
    n,
    printf('local-test-invoice-%04d', n) AS id,
    printf('INV-LOCAL-TEST-%06d', n) AS invoice_number,
    printf('local-test-customer-%03d', CAST((n - 1) / 5 AS INTEGER) + 1) AS customer_id,
    date('now', printf('-%d days', 500 - n)) AS invoice_date,
    ROUND(((n * 17) % 9001) / 100.0, 2) AS previous_pending,
    ROUND(((n * 13) % 1801) / 100.0, 2) AS transport_charge
  FROM invoice_numbers
),
product_lines AS (
  SELECT
    invoice_rows.*,
    line_numbers.position,
    products.id AS product_id,
    products.name AS product_name,
    ROUND(2.0 + ((invoice_rows.n * 7 + line_numbers.position * 11) % 226) / 10.0, 1) AS weight,
    1 + ((invoice_rows.n * 3 + line_numbers.position * 2) % 10) AS bags
  FROM invoice_rows
  JOIN line_numbers
    ON line_numbers.position <= ((invoice_rows.n - 1) % 5) + 1
  JOIN products
    ON products.id = ((invoice_rows.n + line_numbers.position - 2) % 5) + 1
   AND products.is_active = 1
),
priced_lines AS (
  SELECT
    product_lines.*,
    45 + product_lines.product_id * 14
      + ((product_lines.n * 3 + product_lines.position * 7) % 21) AS price
  FROM product_lines
),
line_amounts AS (
  SELECT priced_lines.*, ROUND(weight * price, 2) AS amount
  FROM priced_lines
),
invoice_totals AS (
  SELECT invoice_rows.*, line_totals.subtotal
  FROM invoice_rows
  JOIN (
    SELECT n, ROUND(COALESCE(SUM(amount), 0), 2) AS subtotal
    FROM line_amounts
    GROUP BY n
  ) AS line_totals ON line_totals.n = invoice_rows.n
)
INSERT OR IGNORE INTO invoices (
  id, invoice_number, customer_name, customer_address, customer_phone, invoice_date,
  previous_pending, transport_charge, tax, discount, subtotal, current_bill_amount,
  total_payable, customer_id
)
SELECT
  invoice_totals.id,
  invoice_totals.invoice_number,
  customers.name,
  customers.address,
  customers.phone,
  invoice_totals.invoice_date,
  invoice_totals.previous_pending,
  invoice_totals.transport_charge,
  0,
  0,
  invoice_totals.subtotal,
  invoice_totals.subtotal,
  ROUND(invoice_totals.subtotal + invoice_totals.previous_pending + invoice_totals.transport_charge, 2),
  customers.id
FROM invoice_totals
JOIN customers ON customers.id = invoice_totals.customer_id;

WITH RECURSIVE invoice_numbers(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM invoice_numbers WHERE n < 500
),
line_numbers(position) AS (
  SELECT 1
  UNION ALL
  SELECT position + 1 FROM line_numbers WHERE position < 5
),
invoice_rows AS (
  SELECT
    n,
    printf('local-test-invoice-%04d', n) AS id,
    printf('INV-LOCAL-TEST-%06d', n) AS invoice_number,
    printf('local-test-customer-%03d', CAST((n - 1) / 5 AS INTEGER) + 1) AS customer_id
  FROM invoice_numbers
),
product_lines AS (
  SELECT
    invoice_rows.*,
    line_numbers.position,
    products.id AS product_id,
    products.name AS product_name,
    ROUND(2.0 + ((invoice_rows.n * 7 + line_numbers.position * 11) % 226) / 10.0, 1) AS weight,
    1 + ((invoice_rows.n * 3 + line_numbers.position * 2) % 10) AS bags
  FROM invoice_rows
  JOIN line_numbers
    ON line_numbers.position <= ((invoice_rows.n - 1) % 5) + 1
  JOIN products
    ON products.id = ((invoice_rows.n + line_numbers.position - 2) % 5) + 1
   AND products.is_active = 1
),
priced_lines AS (
  SELECT
    product_lines.*,
    45 + product_lines.product_id * 14
      + ((product_lines.n * 3 + product_lines.position * 7) % 21) AS price
  FROM product_lines
),
line_amounts AS (
  SELECT priced_lines.*, ROUND(weight * price, 2) AS amount
  FROM priced_lines
)
INSERT OR IGNORE INTO invoice_items (
  invoice_id, position, product_name, weight, bags, quantity, price, amount, product_id
)
SELECT
  invoices.id,
  line_amounts.position - 1,
  line_amounts.product_name,
  line_amounts.weight,
  line_amounts.bags,
  line_amounts.bags,
  line_amounts.price,
  line_amounts.amount,
  line_amounts.product_id
FROM line_amounts
JOIN invoices
  ON invoices.id = line_amounts.id
 AND invoices.invoice_number = line_amounts.invoice_number
 AND invoices.customer_id = line_amounts.customer_id
WHERE NOT EXISTS (
  SELECT 1
  FROM invoice_items existing_items
  WHERE existing_items.invoice_id = invoices.id
    AND existing_items.position = line_amounts.position - 1
);

UPDATE invoice_sequences
SET next_value = MAX(
  next_value,
  COALESCE((
    SELECT MAX(CAST(SUBSTR(invoice_number, 5) AS INTEGER)) + 1
    FROM invoices
    WHERE invoice_number LIKE 'INV-%'
      AND LENGTH(SUBSTR(invoice_number, 5)) > 0
      AND SUBSTR(invoice_number, 5) NOT GLOB '*[^0-9]*'
  ), 1)
)
WHERE id = 1;

UPDATE invoice_counters
SET next_value = MAX(
  next_value,
  COALESCE((
    SELECT MAX(CAST(SUBSTR(invoice_number, 5) AS INTEGER)) + 1
    FROM invoices
    WHERE invoice_number LIKE 'INV-%'
      AND LENGTH(SUBSTR(invoice_number, 5)) > 0
      AND SUBSTR(invoice_number, 5) NOT GLOB '*[^0-9]*'
  ), 1)
)
WHERE id = 1;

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

WITH invoice_totals AS (
  SELECT
    customer_id,
    COUNT(*) AS total_invoices,
    CAST(ROUND(COALESCE(SUM(current_bill_amount), 0) * 100) AS INTEGER) AS total_purchase_minor
  FROM invoices
  WHERE customer_id IS NOT NULL
  GROUP BY customer_id
),
product_totals AS (
  SELECT
    invoices.customer_id,
    SUM(CASE WHEN invoice_items.product_id = 1 THEN invoice_items.weight ELSE 0 END) AS product1_weight,
    CAST(ROUND(SUM(CASE WHEN invoice_items.product_id = 1 THEN invoice_items.amount ELSE 0 END) * 100) AS INTEGER) AS product1_amount_minor,
    SUM(CASE WHEN invoice_items.product_id = 2 THEN invoice_items.weight ELSE 0 END) AS product2_weight,
    CAST(ROUND(SUM(CASE WHEN invoice_items.product_id = 2 THEN invoice_items.amount ELSE 0 END) * 100) AS INTEGER) AS product2_amount_minor,
    SUM(CASE WHEN invoice_items.product_id = 3 THEN invoice_items.weight ELSE 0 END) AS product3_weight,
    CAST(ROUND(SUM(CASE WHEN invoice_items.product_id = 3 THEN invoice_items.amount ELSE 0 END) * 100) AS INTEGER) AS product3_amount_minor,
    SUM(CASE WHEN invoice_items.product_id = 4 THEN invoice_items.weight ELSE 0 END) AS product4_weight,
    CAST(ROUND(SUM(CASE WHEN invoice_items.product_id = 4 THEN invoice_items.amount ELSE 0 END) * 100) AS INTEGER) AS product4_amount_minor,
    SUM(CASE WHEN invoice_items.product_id = 5 THEN invoice_items.weight ELSE 0 END) AS product5_weight,
    CAST(ROUND(SUM(CASE WHEN invoice_items.product_id = 5 THEN invoice_items.amount ELSE 0 END) * 100) AS INTEGER) AS product5_amount_minor
  FROM invoices
  JOIN invoice_items ON invoice_items.invoice_id = invoices.id
  WHERE invoices.customer_id IS NOT NULL
  GROUP BY invoices.customer_id
)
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
  invoice_totals.customer_id,
  invoice_totals.total_invoices,
  invoice_totals.total_purchase_minor,
  COALESCE(product_totals.product1_weight, 0),
  COALESCE(product_totals.product1_amount_minor, 0),
  COALESCE(product_totals.product2_weight, 0),
  COALESCE(product_totals.product2_amount_minor, 0),
  COALESCE(product_totals.product3_weight, 0),
  COALESCE(product_totals.product3_amount_minor, 0),
  COALESCE(product_totals.product4_weight, 0),
  COALESCE(product_totals.product4_amount_minor, 0),
  COALESCE(product_totals.product5_weight, 0),
  COALESCE(product_totals.product5_amount_minor, 0),
  CURRENT_TIMESTAMP
FROM invoice_totals
LEFT JOIN product_totals ON product_totals.customer_id = invoice_totals.customer_id
WHERE invoice_totals.customer_id IS NOT NULL
ON CONFLICT(customer_id) DO UPDATE SET
  total_invoices = excluded.total_invoices,
  total_purchase_minor = excluded.total_purchase_minor,
  product1_weight = excluded.product1_weight,
  product1_amount_minor = excluded.product1_amount_minor,
  product2_weight = excluded.product2_weight,
  product2_amount_minor = excluded.product2_amount_minor,
  product3_weight = excluded.product3_weight,
  product3_amount_minor = excluded.product3_amount_minor,
  product4_weight = excluded.product4_weight,
  product4_amount_minor = excluded.product4_amount_minor,
  product5_weight = excluded.product5_weight,
  product5_amount_minor = excluded.product5_amount_minor,
  updated_at = CURRENT_TIMESTAMP;
