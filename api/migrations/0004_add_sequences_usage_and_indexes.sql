CREATE TABLE IF NOT EXISTS invoice_sequences (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  next_value INTEGER NOT NULL
);

INSERT OR IGNORE INTO invoice_sequences (id, next_value)
SELECT 1, COALESCE(MAX(next_value), 1)
FROM invoice_counters;

CREATE TABLE IF NOT EXISTS application_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_date TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_count INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_date, event_type)
);

CREATE TABLE IF NOT EXISTS reconciliation_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ran_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL,
  mismatches INTEGER NOT NULL DEFAULT 0,
  details TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS customers_phone_idx ON customers(phone);
CREATE INDEX IF NOT EXISTS invoices_number_idx ON invoices(invoice_number);
CREATE INDEX IF NOT EXISTS invoices_customer_date_id_idx ON invoices(customer_id, invoice_date DESC, id DESC);
CREATE INDEX IF NOT EXISTS invoices_name_idx ON invoices(customer_name);
CREATE INDEX IF NOT EXISTS invoices_customer_phone_idx ON invoices(customer_phone);
