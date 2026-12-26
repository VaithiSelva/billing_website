import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AnimatedValue from "../../components/AnimatedValue/AnimatedValue";
import Button from "../../components/Button/Button";
import ListActions from "../../components/Common/List/ListActions";
import { useInvoiceDownload } from "../../components/InvoiceDownload/useInvoiceDownload";
import CustomerName from "../../components/Common/List/CustomerName";
import InvoiceNumber from "../../components/Common/List/InvoiceNumber";
import ListView from "../../components/Common/List/ListView";
import Icon from "../../components/Icon/Icon";
import { PRODUCTS } from "../../constants/products";
import { fetchDashboardSummaryRequest } from "../../services/api";
import { formatCurrency, formatDate } from "../../utils/format";
import { getInvoiceTotals } from "../../utils/invoiceData";
import styles from "./style.module.css";

const formatInvoiceCount = (value) => Math.round(value).toLocaleString("en-IN");
const formatWeight = (value) => `${(Number(value) || 0).toLocaleString("en-IN", {
  maximumFractionDigits: 2,
})} KG`;

const DashboardPage = () => {
  const navigate = useNavigate();
  const { requestInvoiceDownload, downloadingId } = useInvoiceDownload();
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
  const products = summary?.products || [];
  const rankedProducts = [...products].sort((first, second) => (
    (Number(second.amount) || 0) - (Number(first.amount) || 0)
  ));
  const productSalesTotal = rankedProducts.reduce((total, product) => total + (Number(product.amount) || 0), 0);
  const topProduct = rankedProducts.reduce((top, product) => (
    !top || (Number(product.amount) || 0) > (Number(top.amount) || 0) ? product : top
  ), null);
  const topProductName = topProduct
    ? PRODUCTS.find((item) => item.id === topProduct.id)?.name || "Product"
    : "";
  const metrics = [
    { key: "sales", label: "Total sales", value: sales, format: formatCurrency, detail: "Across all recorded bills", icon: "dollar", tone: "sales" },
    { key: "invoices", label: "Total invoices", value: invoiceCount, format: formatInvoiceCount, detail: "Bills in your workspace", icon: "receipt", tone: "bills" },
    { key: "average", label: "Average invoice", value: average, format: formatCurrency, detail: "Average bill value", icon: "sparkle", tone: "average" },
  ];

  const columns = [
    { key: "id", label: "Invoice", render: (bill) => <InvoiceNumber value={bill.id} /> },
    { key: "customerName", label: "Customer", render: (bill) => <CustomerName value={bill.customerName} /> },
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
            loading: downloadingId === String(bill.id),
            disabled: Boolean(downloadingId) && downloadingId !== String(bill.id),
            onClick: () => requestInvoiceDownload(bill),
          },
        ]} />
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.heroEyebrow}><span /> SKR VEGETABLES · BUSINESS OVERVIEW</span>
          <h2 className={styles.heroTitle}>The bigger picture,<br />beautifully clear.</h2>
          <p className={styles.heroDescription}>
            Every invoice, every customer, and the health of your business — all in one place.
          </p>
          <div className={styles.heroActions}>
            <Button className={styles.heroButton} onClick={() => navigate("/dashboard/create-bill")}>
              <Icon name="plus" size={17} /> Create a bill
            </Button>
            <Link to="/dashboard/bills" className={styles.heroLink}>
              Browse invoices <Icon name="chevron" size={16} />
            </Link>
          </div>
        </div>
        <aside className={styles.spotlight} aria-label="Top product by sales">
          <div className={styles.spotlightTop}>
            <span className={styles.spotlightIcon}><Icon name="sparkle" size={18} /></span>
            <span>TOP PRODUCT</span>
          </div>
          {topProduct ? (
            <>
              <span className={styles.spotlightLabel}>Leading your product sales</span>
              <strong className={styles.spotlightName}>{topProductName}</strong>
              <strong className={styles.spotlightAmount}>
                <AnimatedValue value={topProduct.amount} format={formatCurrency} />
              </strong>
              <span className={styles.spotlightDetail}>{formatWeight(topProduct.weight)} sold</span>
            </>
          ) : (
            <>
              <strong className={styles.spotlightName}>Your next best seller</strong>
              <span className={styles.spotlightDetail}>Create a bill to see product insights here.</span>
            </>
          )}
          <span className={styles.spotlightMark} aria-hidden="true">
            <Icon name="receipt" size={74} strokeWidth={1.1} />
          </span>
        </aside>
      </section>

      {summaryError && <div className={styles.errorMessage} role="alert"><Icon name="info" size={18} />{summaryError}</div>}

      {summary ? (
        <section className={styles.metricGrid} aria-label="Billing summary">
          {metrics.map((metric, index) => (
            <article
              className={styles.metricCard}
              key={metric.key}
              style={{ animationDelay: `${index * 65}ms` }}
            >
              <div className={`${styles.metricIcon} ${styles[metric.tone]}`}>
                <Icon name={metric.icon} size={20} />
              </div>
              <span className={styles.metricLabel}>{metric.label}</span>
              <strong className={styles.metricValue}>
                <AnimatedValue value={metric.value} format={metric.format} />
              </strong>
              <span className={styles.metricDetail}>{metric.detail}</span>
              <span className={styles.metricAccent} aria-hidden="true" />
            </article>
          ))}
        </section>
      ) : !summaryError && (
        <section className={styles.metricGrid} aria-label="Loading billing summary" role="status">
          {metrics.map((metric) => (
            <div className={styles.metricSkeleton} key={metric.key}>
              <span />
              <span />
              <span />
            </div>
          ))}
        </section>
      )}

      {products.length > 0 && (
        <section className={styles.productSection} aria-labelledby="product-performance-title">
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.sectionEyebrow}>CATALOG PERFORMANCE</span>
              <h2 id="product-performance-title">Product sales</h2>
              <p>See how each product contributes to your sales.</p>
            </div>
            <span className={styles.productCount}>{products.length} PRODUCTS</span>
          </div>
          <div className={styles.productGrid}>
            {rankedProducts.map((product, index) => {
              const name = PRODUCTS.find((item) => item.id === product.id)?.name || "Unknown product";
              const amount = Number(product.amount) || 0;
              const share = productSalesTotal > 0 ? Math.min(100, (amount / productSalesTotal) * 100) : 0;
              return (
                <article className={`${styles.productCard} ${styles[`productTone${index % 5}`]}`} key={product.id}>
                  <div className={styles.productCardTop}>
                    <span className={styles.productIcon}><Icon name="trend" size={18} /></span>
                    <span className={styles.productRank}>{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <span className={styles.productName}>{name}</span>
                  <strong className={styles.productAmount}>{formatCurrency(amount)}</strong>
                  <div
                    className={styles.productProgress}
                    role="progressbar"
                    aria-label={`${name} share of product sales`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(share)}
                  >
                    <span style={{ width: `${share}%` }} />
                  </div>
                  <div className={styles.productFoot}>
                    <span>{formatWeight(product.weight)} sold</span>
                    <strong>{Math.round(share)}%</strong>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <div className={styles.recentBills}>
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
    </div>
  );
};

export default DashboardPage;
