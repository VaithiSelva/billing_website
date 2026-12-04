-- DESTRUCTIVE MANUAL MIGRATION
-- Production backup is required before executing this file.
-- It does not run during normal deployment or migration apply.
--
-- Safety guard:
-- 1. Insert the exact confirmation value below.
-- 2. Run this file once against the production database.
-- 3. Remove the confirmation row afterward.

CREATE TABLE IF NOT EXISTS manual_migration_confirmation (
  migration_name TEXT PRIMARY KEY,
  confirmation TEXT NOT NULL
);

DELETE FROM invoice_items
WHERE EXISTS (
  SELECT 1 FROM manual_migration_confirmation
  WHERE migration_name = 'cleanup_application_data'
    AND confirmation = 'CONFIRM_DELETE_ALL_APPLICATION_DATA'
);

DELETE FROM invoices
WHERE EXISTS (
  SELECT 1 FROM manual_migration_confirmation
  WHERE migration_name = 'cleanup_application_data'
    AND confirmation = 'CONFIRM_DELETE_ALL_APPLICATION_DATA'
);

DELETE FROM sessions
WHERE EXISTS (
  SELECT 1 FROM manual_migration_confirmation
  WHERE migration_name = 'cleanup_application_data'
    AND confirmation = 'CONFIRM_DELETE_ALL_APPLICATION_DATA'
);

UPDATE invoice_counters
SET next_value = 1
WHERE id = 1
  AND EXISTS (
    SELECT 1 FROM manual_migration_confirmation
    WHERE migration_name = 'cleanup_application_data'
      AND confirmation = 'CONFIRM_DELETE_ALL_APPLICATION_DATA'
  );

DELETE FROM manual_migration_confirmation
WHERE migration_name = 'cleanup_application_data';
