import { formatCurrency } from "../../utils/format";
import { getInvoiceProductDetails, getInvoiceTotals } from "../../utils/invoiceData";
import DocumentFrame from "./DocumentFrame";
import styles from "./style.module.css";

const BillDetails = ({ bill, pdfMode = false }) => {
  const totals = getInvoiceTotals(bill);

  return (
    <DocumentFrame title="INVOICE" reference={bill.id} date={bill.date} pdfMode={pdfMode}>
      <section className={styles.customer} aria-label="Customer details">
        <div><span>Customer</span><strong>{bill.customerName || "-"}</strong></div>
        <div><span>Address</span><strong>{bill.customerAddress || "-"}</strong></div>
        <div><span>Phone number</span><strong>{bill.customerPhone || "-"}</strong></div>
      </section>

      <section className={styles.products} aria-label="Product details">
        {!pdfMode && <h3>Product details</h3>}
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

      <section className={`${styles.totals} ${pdfMode ? styles.pdfTotals : ""}`} aria-label="Bill totals">
        <div className={styles.currentBill}>
          <span>Current bill</span><strong>{formatCurrency(totals.current)}</strong>
        </div>
        <div className={styles.pendingCharges}>
          <span>Previous pending</span><strong>{formatCurrency(totals.previous)}</strong>
          <span>Transport charge</span><strong>{formatCurrency(totals.transport)}</strong>
        </div>
        <div className={styles.pendingTotals}>
          <span className={styles.totalLabel}>Total amount payable</span>
          <strong className={styles.totalAmount}>{formatCurrency(totals.payable)}</strong>
        </div>
      </section>
    </DocumentFrame>
  );
};

export default BillDetails;
