ALTER TABLE products ADD COLUMN product_key TEXT;

UPDATE products
SET product_key = 'PRD-' || printf('%06d', id)
WHERE product_key IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS products_product_key_idx
ON products(product_key);

CREATE TRIGGER IF NOT EXISTS products_assign_key_after_insert
AFTER INSERT ON products
BEGIN
  UPDATE products
  SET product_key = 'PRD-' || printf('%06d', NEW.id)
  WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS products_key_immutable
BEFORE UPDATE OF product_key ON products
WHEN OLD.product_key IS NOT NULL AND OLD.product_key IS NOT NEW.product_key
BEGIN
  SELECT RAISE(ABORT, 'Product key cannot be changed.');
END;
