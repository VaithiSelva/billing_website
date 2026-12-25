import { useEffect, useState } from "react";
import Card from "../../../components/Card/Card";
import Icon from "../../../components/Icon/Icon";
import ListHeader from "../../../components/Common/List/ListHeader";
import Text from "../../../components/Text/Text";
import { fetchTodaySalesRequest } from "../../../services/api";
import { formatCurrency, formatDate } from "../../../utils/format";
import styles from "./TodaySales.module.css";

const SalesDay = ({ title, sales }) => (
  <Card className={styles.dayCard}>
    <header className={styles.dayHeader}>
      <div>
        <span>{title}</span>
        <h2>{sales ? formatDate(sales.date) : "—"}</h2>
      </div>
      <span className={styles.dayIcon}><Icon name="trend" size={20} /></span>
    </header>
    <div className={styles.metrics}>
      <div><span>Total sales</span><strong>{formatCurrency(sales?.totalSales || 0)}</strong></div>
      <div><span>Total weight</span><strong>{`${(Number(sales?.totalWeight) || 0).toLocaleString("en-IN")} kg`}</strong></div>
    </div>
    <div className={styles.productTableWrap}>
      <table className={styles.productTable}>
        <thead>
          <tr><th>Product</th><th>Quantity (kg)</th><th>Amount</th></tr>
        </thead>
        <tbody>
          {sales?.products?.length ? sales.products.map((product) => (
            <tr key={product.productName}>
              <td>{product.productName}</td>
              <td>{Number(product.totalWeight || 0).toLocaleString("en-IN")}</td>
              <td>{formatCurrency(product.totalAmount)}</td>
            </tr>
          )) : (
            <tr><td colSpan="3" className={styles.empty}>No sales recorded on this date.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  </Card>
);

const TodaySalesPage = () => {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const result = await fetchTodaySalesRequest();
        if (!active) return;
        setReport(result);
        setLastUpdated(new Date());
        setError("");
      } catch (requestError) {
        if (active) setError(requestError instanceof Error ? requestError.message : String(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    refresh();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.page}>
      <section className={styles.reportHeader}>
        <ListHeader
          title="Sales by day"
          description="Compare yesterday's and today's product sales."
        />
      </section>
      <div className={styles.refreshStatus} aria-live="polite">
        <span className={styles.liveDot} />
        {lastUpdated
          ? `Updated ${lastUpdated.toLocaleTimeString("en-IN")}`
          : "Sales report loads when this page opens or an invoice is saved."}
      </div>
      {error && <Text role="alert" className={styles.error}>{error}</Text>}
      {loading && !report ? (
        <Card className={styles.loading} role="status">Loading sales details…</Card>
      ) : (
        <div className={styles.days}>
          <SalesDay title="Yesterday's sales" sales={report?.yesterday} />
          <SalesDay title="Today's sales" sales={report?.today} />
        </div>
      )}
    </div>
  );
};

export default TodaySalesPage;
