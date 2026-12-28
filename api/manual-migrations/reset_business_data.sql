DELETE FROM invoice_items;
DELETE FROM invoices;

DELETE FROM customer_summary;
DELETE FROM customers;

DELETE FROM sessions;
DELETE FROM auth_challenges;
DELETE FROM auth_audit_log;
DELETE FROM admin_recovery_codes;

DELETE FROM application_usage;
DELETE FROM reconciliation_runs;

INSERT INTO invoice_counters (id, next_value)
VALUES (1, __STARTING_INVOICE_NUMBER__)
ON CONFLICT (id) DO UPDATE SET next_value = excluded.next_value;

INSERT INTO invoice_sequences (id, next_value)
VALUES (1, __STARTING_INVOICE_NUMBER__)
ON CONFLICT (id) DO UPDATE SET next_value = excluded.next_value;

DELETE FROM dashboard_summary;
INSERT INTO dashboard_summary (id) VALUES (1);
