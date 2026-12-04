-- MANUAL MIGRATION
-- Set the starting invoice number before production billing begins.
-- Replace the placeholder value 1001 before executing this file.
-- If invoices already exist, this migration intentionally makes no counter change.

UPDATE invoice_counters
SET next_value = 1001
WHERE id = 1
  AND NOT EXISTS (SELECT 1 FROM invoices);
