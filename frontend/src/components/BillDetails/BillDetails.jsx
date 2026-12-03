import { formatCurrency, formatDate } from "../../utils/format";
import { getInvoiceProductDetails, getInvoiceTotals, invoiceShop } from "../../utils/invoiceData";
import styles from "./style.module.css";

const BillDetails = ({ bill }) => {
  const totals = getInvoiceTotals(bill);

  return (
    <article className={styles.bill}>
      <header className={styles.header}>
        <div className={styles.brandHeader}>
          <img
            className={styles.logo}
            src={`${import.meta.env.BASE_URL}skr-vegetables-white-logo.png`}
            alt="SKR Vegetables"
          />
          <div className={styles.shopDetails}>
            <strong>{invoiceShop.name}</strong>
            <span>{invoiceShop.businessName}</span>
            <small>{invoiceShop.tagline}</small>
            <small>{invoiceShop.address}</small>
            <small>Mobile: {invoiceShop.mobile}</small>
          </div>
        </div>
        <div className={styles.invoiceHeading}>
          <span className={styles.eyebrow}>INVOICE</span>
          <h2>{bill.id}</h2>
          <span className={styles.date}>{formatDate(bill.date)}</span>
        </div>
      </header>

      <section className={styles.customer} aria-label="Customer details">
        <div><span>Customer</span><strong>{bill.customerName || "-"}</strong></div>
        <div><span>Address</span><strong>{bill.customerAddress || "-"}</strong></div>
        <div><span>Phone number</span><strong>{bill.customerPhone || "-"}</strong></div>
      </section>

      <section className={styles.products} aria-label="Product details">
        <h3>Product details</h3>
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr><th>Product</th><th>Rate</th><th>Weight / bag</th><th>Bags</th><th>Amount</th></tr>
            </thead>
            <tbody>
              {(bill.products || []).map((product, index) => {
                const details = getInvoiceProductDetails(product);
                return (
                  <tr key={`${product.productName}-${index}`}>
                    <td>{product.productName || "-"}</td>
                    <td>{formatCurrency(details.rate)}</td>
                    <td>{details.weight}</td>
                    <td>{details.bags}</td>
                    <td>{formatCurrency(details.amount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.totals} aria-label="Bill totals">
        <span>Current bill</span><strong>{formatCurrency(totals.current)}</strong>
        <span>Previous pending</span><strong>{formatCurrency(totals.previous)}</strong>
        <span>Transport charge</span><strong>{formatCurrency(totals.transport)}</strong>
        <span className={styles.totalLabel}>Total amount payable</span>
        <strong className={styles.totalAmount}>{formatCurrency(totals.payable)}</strong>
      </section>
    </article>
  );
};

export default BillDetails;
