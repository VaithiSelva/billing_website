import { useEffect, useState } from "react";
import Button from "../../../components/Button/Button";
import Card from "../../../components/Card/Card";
import AnimatedValue from "../../../components/AnimatedValue/AnimatedValue";
import Icon from "../../../components/Icon/Icon";
import ListHeader from "../../../components/Common/List/ListHeader";
import ListView from "../../../components/Common/List/ListView";
import Text from "../../../components/Text/Text";
import { fetchTodaySalesRequest } from "../../../services/api";
import { formatCurrency, formatDate } from "../../../utils/format";
import { downloadTodaySalesPdf } from "../../../utils/invoicePdf";
import styles from "./TodaySales.module.css";

const formatInvoiceCount = (value) => Math.round(value).toLocaleString("en-IN");

const TodaySalesPage = () => {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    fetchTodaySalesRequest()
      .then((result) => active && setReport(result))
      .catch((requestError) => active && setError(requestError instanceof Error ? requestError.message : String(requestError)));
    return () => { active = false; };
  }, []);

  const download = async () => {
    setError("");
    setDownloading(true);
    try {
      await downloadTodaySalesPdf(report);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setDownloading(false);
    }
  };

  const columns = [
    { key: "invoice_number", label: "Invoice" },
    { key: "customer_name", label: "Customer" },
    { key: "invoice_date", label: "Date", render: (row) => formatDate(row.invoice_date) },
    { key: "current_bill_amount", label: "Amount", render: (row) => formatCurrency(row.current_bill_amount) },
  ];

  return (
    <div className={styles.page}>
      <section className={styles.reportHeader}>
        <ListHeader
          title="Today sales report"
          description={report?.date ? `Sales activity for ${formatDate(report.date)}` : "Loading today's sales activity"}
          actions={(
            <Button loading={downloading} disabled={!report} onClick={download}>
              <Icon name="download" size={17} /> Download report
            </Button>
          )}
        />
      </section>
      {error && <Text role="alert">{error}</Text>}
      <div className={styles.stats}>
        <Card className={`${styles.card} ${styles.invoiceCard}`}>
          <div className={styles.cardIcon}><Icon name="receipt" size={20} /></div>
          <div className={styles.metric}>
            <Text>Total invoices</Text>
            <strong><AnimatedValue value={report?.totalInvoices || 0} format={formatInvoiceCount} /></strong>
          </div>
          <span className={styles.cardNote}>Invoices issued today</span>
        </Card>
        <Card className={`${styles.card} ${styles.salesCard}`}>
          <div className={styles.cardIcon}><Icon name="trend" size={20} /></div>
          <div className={styles.metric}>
            <Text>Total sales</Text>
            <strong><AnimatedValue value={report?.totalSales || 0} format={formatCurrency} /></strong>
          </div>
          <span className={styles.cardNote}>Value of today's invoices</span>
        </Card>
      </div>
      <div className={styles.invoiceList}>
        <ListView
          title="Invoices today"
          description="A breakdown of invoices included in this report."
          columns={columns}
          data={report?.invoices || []}
          rowKey="invoice_number"
          loading={!report}
          emptyMessage="No sales recorded today."
        />
      </div>
    </div>
  );
};

export default TodaySalesPage;
