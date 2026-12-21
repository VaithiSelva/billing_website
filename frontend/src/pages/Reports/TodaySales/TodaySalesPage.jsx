import { useEffect, useState } from "react";
import Button from "../../../components/Button/Button";
import Card from "../../../components/Card/Card";
import AnimatedValue from "../../../components/AnimatedValue/AnimatedValue";
import Icon from "../../../components/Icon/Icon";
import ListHeader from "../../../components/Common/List/ListHeader";
import CustomerName from "../../../components/Common/List/CustomerName";
import InvoiceNumber from "../../../components/Common/List/InvoiceNumber";
import ListActions from "../../../components/Common/List/ListActions";
import ListView from "../../../components/Common/List/ListView";
import { useInvoiceDownload } from "../../../components/InvoiceDownload/useInvoiceDownload";
import Text from "../../../components/Text/Text";
import { useNavigate } from "react-router-dom";
import { fetchBillRequest, fetchTodaySalesRequest } from "../../../services/api";
import { formatCurrency, formatDate } from "../../../utils/format";
import { downloadTodaySalesPdf } from "../../../utils/invoicePdf";
import styles from "./TodaySales.module.css";

const formatInvoiceCount = (value) => Math.round(value).toLocaleString("en-IN");

const TodaySalesPage = () => {
  const navigate = useNavigate();
  const requestInvoiceDownload = useInvoiceDownload();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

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
      let exportReport = report;
      if (report.pagination.pages > report.pagination.page) {
        const invoices = [...report.invoices];
        for (let page = report.pagination.page + 1; page <= report.pagination.pages; page += 1) {
          const result = await fetchTodaySalesRequest({
            page,
            limit: report.pagination.limit,
            date: report.date,
          });
          invoices.push(...result.invoices);
        }
        exportReport = { ...report, invoices };
      }
      await downloadTodaySalesPdf(exportReport);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setDownloading(false);
    }
  };

  const downloadInvoice = async (invoiceNumber) => {
    setError("");
    try {
      const bill = await fetchBillRequest(invoiceNumber);
      requestInvoiceDownload(bill);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    }
  };

  const loadMore = async () => {
    if (!report?.pagination || loadingMore || report.pagination.page >= report.pagination.pages) return;
    setLoadingMore(true);
    setError("");
    try {
      const next = await fetchTodaySalesRequest({
        page: report.pagination.page + 1,
        limit: report.pagination.limit,
        date: report.date,
      });
      setReport((current) => current && ({
        ...current,
        ...next,
        invoices: [
          ...current.invoices,
          ...next.invoices.filter((invoice) => !current.invoices.some(
            (loaded) => loaded.invoice_number === invoice.invoice_number,
          )),
        ],
      }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setLoadingMore(false);
    }
  };

  const columns = [
    { key: "invoice_number", label: "Invoice", render: (row) => <InvoiceNumber value={row.invoice_number} /> },
    { key: "customer_name", label: "Customer", render: (row) => <CustomerName value={row.customer_name} /> },
    { key: "invoice_date", label: "Date", render: (row) => formatDate(row.invoice_date) },
    { key: "current_bill_amount", label: "Amount", render: (row) => formatCurrency(row.current_bill_amount) },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <ListActions actions={[
          {
            icon: "view",
            label: `View ${row.invoice_number}`,
            tooltip: "View",
            onClick: () => navigate(`/dashboard/bills/${encodeURIComponent(row.invoice_number)}`),
          },
          {
            icon: "download",
            label: `Download ${row.invoice_number}`,
            tooltip: "Download",
            onClick: () => downloadInvoice(row.invoice_number),
          },
        ]} />
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <section className={styles.reportHeader}>
        <ListHeader
          title="Sales breakdown"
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
          loadMore={report?.pagination && {
            onClick: report.pagination.page < report.pagination.pages ? loadMore : undefined,
            loading: loadingMore,
            summary: `${report.invoices.length.toLocaleString("en-IN")} of ${report.pagination.total.toLocaleString("en-IN")} invoices`,
            label: "Load more invoices",
            loadingLabel: "Loading more invoices…",
          }}
        />
      </div>
    </div>
  );
};

export default TodaySalesPage;
