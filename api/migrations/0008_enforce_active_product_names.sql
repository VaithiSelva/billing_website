CREATE UNIQUE INDEX IF NOT EXISTS products_active_name_nocase_idx
ON products(name COLLATE NOCASE)
WHERE is_active = 1;
