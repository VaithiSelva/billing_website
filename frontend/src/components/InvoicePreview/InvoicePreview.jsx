import { formatCurrency, formatDate } from "../../utils/format";
import { getInvoiceProductDetails, getInvoiceTotals, invoiceShop } from "../../utils/invoiceData";
import styles from "./style.module.css";

const InvoicePreview = ({ bill }) => {
  const totals = getInvoiceTotals(bill);

  return (
    <article className={styles.invoice} aria-label={`Invoice ${bill.id}`}>
      <header className={styles.header}>
        <span className={styles.logo}><img src={`${import.meta.env.BASE_URL}skr-vegetables-black-logo.png`} alt="SKR Vegetables logo" /></span>
        <div className={styles.shopDetails}>
          <h1 className={styles.shopName}>{invoiceShop.name}</h1>
          <strong>{invoiceShop.businessName}</strong>
          <span>{invoiceShop.tagline}</span>
          <span>{invoiceShop.address}</span>
          <span><strong>Mobile:</strong> {invoiceShop.mobile}</span>
        </div>
      </header>

      <h2 className={styles.invoiceTitle}>INVOICE</h2>

      <section className={styles.customer} aria-label="Customer and invoice information">
        <div>
          <span>Customer Name</span>
          <strong>{bill.customerName || "-"}</strong>
          <span>Date</span>
          <strong>{formatDate(bill.date)}</strong>
          <span>Address</span>
          <strong>{bill.customerAddress || "-"}</strong>
        </div>
        <div>
          <span>Invoice No</span>
          <strong>{bill.id || "-"}</strong>
          <span>Mobile Number</span>
          <strong>{bill.customerPhone || "-"}</strong>
        </div>
      </section>

      <section className={styles.items} aria-label="Product details">
        <h2 className={styles.sectionLabel}>PRODUCT DETAILS</h2>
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
              <th>Bag</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {(bill.products || []).map((product, index) => {
              const details = getInvoiceProductDetails(product);
              return (
                <tr key={`${product.productName}-${index}`}>
                  <td>{product.productName || "-"}</td>
                  <td>{formatCurrency(details.rate)}</td>
                  <td>{details.weight} kg</td>
                  <td>{details.bags}</td>
                  <td className={styles.lineAmount}>{formatCurrency(details.amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className={styles.summary} aria-label="Bill summary">
        <div><strong>Product Total</strong><span>{formatCurrency(totals.current)}</span></div>
        <div><strong>Previous Pending</strong><span>{formatCurrency(totals.previous)}</span></div>
        <div><strong>Transport Charge</strong><span>{formatCurrency(totals.transport)}</span></div>
        <div className={styles.grandTotal}>
          <strong>GRAND TOTAL</strong>
          <strong>{formatCurrency(totals.payable)}</strong>
        </div>
      </section>

      <footer className={styles.footer}>
        <div><span>Customer Signature</span><span>Authorized Signature</span></div>
        <p>Thank You For Your Business!</p>
      </footer>
    </article>
  );
};

export default InvoicePreview;
