-- Correct existing line amounts and invoice totals without changing invoice numbers.
-- Bags remain informational and are not included in the amount calculation.
UPDATE invoice_items
SET amount = ROUND(price * weight, 2);

UPDATE invoices
SET subtotal = (
      SELECT COALESCE(SUM(amount), 0)
      FROM invoice_items
      WHERE invoice_items.invoice_id = invoices.id
    ),
    current_bill_amount =
      (
        SELECT COALESCE(SUM(amount), 0)
        FROM invoice_items
        WHERE invoice_items.invoice_id = invoices.id
      ) + tax - discount,
    total_payable =
      (
        SELECT COALESCE(SUM(amount), 0)
        FROM invoice_items
        WHERE invoice_items.invoice_id = invoices.id
      ) + tax - discount + previous_pending + transport_charge,
    updated_at = CURRENT_TIMESTAMP;
