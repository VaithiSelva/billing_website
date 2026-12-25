DROP TRIGGER IF EXISTS products_assign_key_after_insert;
DROP TRIGGER IF EXISTS products_key_immutable;
DROP INDEX IF EXISTS products_product_key_idx;

ALTER TABLE products DROP COLUMN product_key;
