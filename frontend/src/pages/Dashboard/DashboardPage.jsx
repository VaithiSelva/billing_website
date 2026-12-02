import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import Heading from "../../components/Heading/Heading";
import Icon from "../../components/Icon/Icon";
import Table from "../../components/Table/Table";
import Text from "../../components/Text/Text";
import { fetchDashboardSummaryRequest } from "../../services/api";
import { formatCurrency, formatDate } from "../../utils/format";
import styles from "./style.module.css";

const DashboardPage = () => {
  const bills = useSelector((state) => state.bills.bills);
  const pagination = useSelector((state) => state.bills.pagination);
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

  const sales = summary?.sales ?? bills.reduce((total, bill) => total + Number(bill.total || 0), 0);
  const invoiceCount = summary?.totalInvoices ?? pagination.total;
  const average = summary?.average ?? (bills.length ? sales / bills.length : 0);
  const recentBills = summary?.recentBills
    || [...bills].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  const columns = [
    { key: "id", label: "Bill number", render: (bill) => <strong className={styles.billId}>{bill.id}</strong> },
    { key: "customerName", label: "Customer", render: (bill) => <span className={styles.customer}>{bill.customerName}</span> },
    { key: "date", label: "Date", render: (bill) => formatDate(bill.date) },
    { key: "total", label: "Amount", render: (bill) => <strong>{formatCurrency(bill.total)}</strong> },
    { key: "status", label: "Status", render: () => <span className={styles.paid}><span />Paid</span> },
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

      <section className={styles.stats} aria-label="Billing summary">
        <Card className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.salesIcon}`}><Icon name="dollar" size={21} /></div>
          <div className={styles.statLabel}>Total sales</div>
          <div className={styles.statValue}>{formatCurrency(sales)}</div>
          <div className={styles.statNote}><Icon name="trend" size={15} /> Across all recorded bills</div>
        </Card>
        <Card className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.billsIcon}`}><Icon name="receipt" size={21} /></div>
          <div className={styles.statLabel}>Total bills</div>
          <div className={styles.statValue}>{invoiceCount}</div>
          <div className={styles.statNote}><Icon name="clock" size={15} /> In your billing workspace</div>
        </Card>
        <Card className={`${styles.statCard} ${styles.averageCard}`}>
          <div className={`${styles.statIcon} ${styles.averageIcon}`}><Icon name="sparkle" size={21} /></div>
          <div className={styles.statLabel}>Average bill</div>
          <div className={styles.statValue}>{formatCurrency(average)}</div>
          <div className={styles.statNote}>Per customer invoice</div>
        </Card>
      </section>
      {summaryError && <Text role="alert">{summaryError}</Text>}

      <Card className={styles.recentCard}>
        <div className={styles.sectionHeader}>
          <div><Heading>Recent bills</Heading><Text>Your latest customer invoices at a glance.</Text></div>
          <Link className={styles.viewAll} to="/dashboard/bills">View all bills <Icon name="chevron" size={16} /></Link>
        </div>
        <Table columns={columns} rows={recentBills} emptyMessage="Create your first bill to see it here." />
      </Card>
    </div>
  );
};

export default DashboardPage;
