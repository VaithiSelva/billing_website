import { getInvoiceProductDetails, getInvoiceTotals } from "../../utils/invoiceData";
import {
  formatInvoiceCurrency,
  getInvoiceTranslations,
  translateProductName,
} from "../../utils/invoiceTranslations";
import DocumentFrame from "./DocumentFrame";
import styles from "./style.module.css";

const BillDetails = ({ bill, language = "en", pdfMode = false }) => {
  const totals = getInvoiceTotals(bill);
  const labels = getInvoiceTranslations(language);
  const currency = (amount) => formatInvoiceCurrency(amount, language);

  return (
    <DocumentFrame title={labels.invoice} reference={bill.id} date={bill.date} language={language} pdfMode={pdfMode}>
      <section className={styles.customer} aria-label={labels.customer}>
        <div><span>{labels.customer}</span><strong>{bill.customerName || "-"}</strong></div>
        <div><span>{labels.address}</span><strong>{bill.customerAddress || "-"}</strong></div>
        <div><span>{labels.phone}</span><strong>{bill.customerPhone || "-"}</strong></div>
      </section>

      <section className={styles.products} aria-label={labels.productDetails}>
        {!pdfMode && <h3>{labels.productDetails}</h3>}
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>{labels.product}</th>
                <th>{labels.rate}</th>
                <th>{labels.weightPerBag}</th>
                <th>{labels.bags}</th>
                <th>{labels.amount}</th>
              </tr>
            </thead>
            <tbody>
              {(bill.products || []).map((product, index) => {
                const details = getInvoiceProductDetails(product);
                return (
                  <tr key={`${product.productName}-${index}`}>
                    <td>{translateProductName(product.productName || "-", language)}</td>
                    <td>{currency(details.rate)}</td>
                    <td>{details.weight}</td>
                    <td>{details.bags}</td>
                    <td>{currency(details.amount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${styles.totals} ${pdfMode ? styles.pdfTotals : ""}`} aria-label={labels.totalPayable}>
        <div className={styles.currentBill}>
          <span>{labels.currentBill}</span><strong>{currency(totals.current)}</strong>
        </div>
        <div className={styles.pendingCharges}>
          <span>{labels.previousPending}</span><strong>{currency(totals.previous)}</strong>
          <span>{labels.transportCharge}</span><strong>{currency(totals.transport)}</strong>
        </div>
        <div className={styles.pendingTotals}>
          <span className={styles.totalLabel}>{labels.totalPayable}</span>
          <strong className={styles.totalAmount}>{currency(totals.payable)}</strong>
        </div>
      </section>
    </DocumentFrame>
  );
};

export default BillDetails;
