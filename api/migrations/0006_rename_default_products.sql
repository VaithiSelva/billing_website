UPDATE products SET name = 'Lemon' WHERE id = 1;
UPDATE products SET name = 'Amla' WHERE id = 2;
UPDATE products SET name = 'Drumstick' WHERE id = 3;
UPDATE products SET name = 'Garlic' WHERE id = 4;
UPDATE products SET name = 'Mango' WHERE id = 5;

UPDATE invoice_items SET product_name = 'Lemon'
WHERE product_id = 1 OR lower(trim(product_name)) = 'product 1';
UPDATE invoice_items SET product_name = 'Amla'
WHERE product_id = 2 OR lower(trim(product_name)) = 'product 2';
UPDATE invoice_items SET product_name = 'Drumstick'
WHERE product_id = 3 OR lower(trim(product_name)) = 'product 3';
UPDATE invoice_items SET product_name = 'Garlic'
WHERE product_id = 4 OR lower(trim(product_name)) = 'product 4';
UPDATE invoice_items SET product_name = 'Mango'
WHERE product_id = 5 OR lower(trim(product_name)) = 'product 5';
