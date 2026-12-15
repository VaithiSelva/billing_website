import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../../components/Button/Button";
import ListActions from "../../components/Common/List/ListActions";
import ListView from "../../components/Common/List/ListView";
import DashboardMetrics from "../../components/DashboardMetrics/DashboardMetrics";
import Heading from "../../components/Heading/Heading";
import Icon from "../../components/Icon/Icon";
import Text from "../../components/Text/Text";
import { fetchDashboardSummaryRequest } from "../../services/api";
import { formatCurrency, formatDate } from "../../utils/format";
import { downloadInvoicePdf } from "../../utils/invoicePdf";
import { getInvoiceTotals } from "../../utils/invoiceData";
import styles from "./style.module.css";

const formatInvoiceCount = (value) => Math.round(value).toLocaleString("en-IN");

const DashboardPage = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState("");

  useEffect(() => {
    let active = true;
    fetchDashboardSummaryRequest()
      .then((result) => {
        if (active) setSummary(result);
      })
      .catch((error) => {
        if (active) setSummaryError(error instanceof Error ? error.message : String(error));
      });
    return () => {
      active = false;
    };
  }, []);

  const sales = summary?.sales ?? 0;
  const invoiceCount = summary?.totalInvoices ?? 0;
  const average = summary?.average ?? 0;
  const recentBills = (summary?.recentBills || []).slice(0, 5);

  const columns = [
    { key: "id", label: "Invoice", render: (bill) => <strong className={styles.billId}>{bill.id}</strong> },
    { key: "customerName", label: "Customer", render: (bill) => <span className={styles.customer}>{bill.customerName}</span> },
    { key: "date", label: "Date", render: (bill) => formatDate(bill.date) },
    { key: "total", label: "Amount", render: (bill) => <strong>{formatCurrency(getInvoiceTotals(bill).payable)}</strong> },
    {
      key: "actions",
      label: "Action",
      render: (bill) => (
        <ListActions actions={[
          {
            icon: "view",
            label: `View ${bill.id}`,
            tooltip: "View",
            onClick: () => navigate(`/dashboard/bills/${encodeURIComponent(bill.id)}`),
          },
          {
            icon: "download",
            label: `Download ${bill.id}`,
            tooltip: "Download",
            onClick: () => downloadInvoicePdf(bill).catch((error) => {
              setSummaryError(error instanceof Error ? error.message : String(error));
            }),
          },
        ]} />
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <section className={styles.welcomeBanner}>
        <div>
          <span className={styles.bannerEyebrow}>YOUR BUSINESS AT A GLANCE</span>
          <Heading>Make room for what’s next.</Heading>
          <Text>Track every invoice and keep your business moving forward.</Text>
        </div>
        <Link to="/dashboard/create-bill" className={styles.bannerAction}>
          <Button><Icon name="plus" size={17} /> Create a bill</Button>
        </Link>
        <span className={styles.bannerMark} aria-hidden="true"><Icon name="receipt" size={90} strokeWidth={1} /></span>
      </section>

      <DashboardMetrics
        label="Billing summary"
        className={styles.stats}
        metrics={[
          { key: "sales", label: "Total sales", value: sales, format: formatCurrency, detail: "Across all recorded bills", icon: "dollar", tone: "sales" },
          { key: "invoices", label: "Total invoices", value: invoiceCount, format: formatInvoiceCount, detail: "In your billing workspace", icon: "receipt", tone: "bills" },
          { key: "average", label: "Average invoice", value: average, format: formatCurrency, detail: "Per customer invoice", icon: "sparkle", tone: "average", className: styles.averageCard },
        ]}
      />
      {summaryError && <Text role="alert">{summaryError}</Text>}

      {summary?.products && (
        <DashboardMetrics
          label="Product sales"
          className={styles.stats}
          metrics={summary.products.map((product) => ({
            key: `product-${product.id}`,
            label: `Product ${product.id}`,
            value: product.amount,
            format: formatCurrency,
            detail: `${product.weight} KG sold`,
          }))}
        />
      )}

      <ListView
        title="Recent bills"
        subtitle="Your latest customer invoices at a glance."
        actions={<Link className={styles.viewAll} to="/dashboard/bills">View all bills <Icon name="chevron" size={16} /></Link>}
        columns={columns}
        listData={recentBills}
        loading={!summary && !summaryError}
        emptyMessage="Create your first bill to see it here."
      />
    </div>
  );
};

export default DashboardPage;
