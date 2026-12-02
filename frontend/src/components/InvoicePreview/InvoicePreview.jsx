import { forwardRef } from "react";
import { formatCurrency, formatDate } from "../../utils/format";
import { getInvoiceProductDetails, getInvoiceTotals, invoiceShop } from "../../utils/invoiceData";
import styles from "./style.module.css";

const InvoicePreview = forwardRef(({ bill }, ref) => {
  const totals = getInvoiceTotals(bill);

  return (
    <article className={styles.invoice} ref={ref} aria-label={`Invoice ${bill.id}`}>
      <header className={styles.header}>
        <div className={styles.shop}>
          <span className={styles.logo} aria-hidden="true">L</span>
          <div className={styles.shopDetails}>
            <h1 className={styles.shopName}>{invoiceShop.name}</h1>
            <span>{invoiceShop.owner} <i aria-hidden="true">·</i> {invoiceShop.mobile}</span>
            <span>{invoiceShop.address}</span>
          </div>
        </div>
        <div className={styles.invoiceMeta}>
          <strong className={styles.invoiceTitle}>Sales invoice</strong>
          <div><span>Invoice number</span><strong>{bill.id}</strong></div>
          <div><span>Sales date</span><strong>{formatDate(bill.date)}</strong></div>
        </div>
      </header>

      <section className={styles.customer} aria-label="Customer information">
        <span className={styles.sectionLabel}>Bill to</span>
        <div className={styles.customerName}>
          <span>Customer</span>
          <strong>{bill.customerName || "—"}</strong>
        </div>
        <div className={styles.customerPhone}>
          <span>Mobile number</span>
          <strong>{bill.customerPhone || "—"}</strong>
        </div>
        <div className={styles.customerAddress}>
          <span>Customer address</span>
          <strong>{bill.customerAddress || "—"}</strong>
        </div>
      </section>

      <section className={styles.items} aria-label="Invoice items">
        <h2 className={styles.sectionLabel}>Invoice items</h2>
        <table className={styles.table}>
          <colgroup>
            <col className={styles.productColumn} />
            <col className={styles.rateColumn} />
            <col className={styles.weightColumn} />
            <col className={styles.bagsColumn} />
            <col className={styles.amountColumn} />
          </colgroup>
          <thead>
            <tr>
              <th>Product</th>
              <th>Rate</th>
              <th>Weight</th>
              <th>Bags</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {(bill.products || []).map((product, index) => {
              const details = getInvoiceProductDetails(product);
              return (
                <tr key={`${product.productName}-${index}`}>
                  <td>{product.productName || "—"}</td>
                  <td>{formatCurrency(details.rate)}</td>
                  <td>{details.weight}</td>
                  <td>{details.bags}</td>
                  <td className={styles.lineAmount}>{formatCurrency(details.amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className={styles.summary} aria-label="Bill summary">
        <div className={styles.summaryRow}>
          <span>Previous pending amount</span>
          <strong>{formatCurrency(totals.previous)}</strong>
        </div>
        <div className={styles.summaryRow}>
          <span>Current bill amount</span>
          <strong>{formatCurrency(totals.current)}</strong>
        </div>
        <div className={styles.payable}>
          <strong>Total amount payable</strong>
          <strong>{formatCurrency(totals.payable)}</strong>
        </div>
      </section>

      <footer className={styles.footer}>Thank you for your business.</footer>
    </article>
  );
});

InvoicePreview.displayName = "InvoicePreview";

export default InvoicePreview;
