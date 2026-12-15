import { formatCurrency, formatDate } from "../../utils/format";
import DocumentFrame from "./DocumentFrame";
import invoiceStyles from "./style.module.css";
import styles from "./todaySalesDocument.module.css";

const TodaySalesDocument = ({ report, pdfMode = false }) => (
  <DocumentFrame
    title="TODAY SALES REPORT"
    reference={formatDate(report.date)}
    date={report.date}
    pdfMode={pdfMode}
  >
    <section className={styles.summary} aria-label="Sales report summary">
      <div><span>Report date</span><strong>{formatDate(report.date)}</strong></div>
      <div><span>Total invoices</span><strong>{report.totalInvoices || 0}</strong></div>
      <div><span>Total sales</span><strong>{formatCurrency(report.totalSales || 0)}</strong></div>
    </section>
    <section className={invoiceStyles.products} aria-label="Invoices included in report">
      <h3>Invoices today</h3>
      <div className={invoiceStyles.tableWrap}>
        <table className={styles.reportTable}>
          <thead>
            <tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Amount</th></tr>
          </thead>
          <tbody>
            {(report.invoices || []).map((invoice) => (
              <tr key={invoice.invoice_number}>
                <td>{invoice.invoice_number}</td>
                <td>{invoice.customer_name || "-"}</td>
                <td>{formatDate(invoice.invoice_date)}</td>
                <td>{formatCurrency(invoice.current_bill_amount)}</td>
              </tr>
            ))}
            {!report.invoices?.length && (
              <tr><td colSpan="4" className={styles.empty}>No sales recorded on this date.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  </DocumentFrame>
);

export default TodaySalesDocument;
