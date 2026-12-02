import { useState } from "react";
import { useSelector } from "react-redux";
import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import Heading from "../../components/Heading/Heading";
import Icon from "../../components/Icon/Icon";
import Table from "../../components/Table/Table";
import Text from "../../components/Text/Text";
import { formatCurrency, formatDate } from "../../utils/format";
import { getInvoiceTotals } from "../../utils/invoiceData";
import { downloadBillsZip, downloadInvoicePdf } from "../../utils/invoicePdf";
import styles from "./style.module.css";

const DownloadAllBillsPage = () => {
  const bills = useSelector((state) => state.bills.bills);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const downloadOne = async (bill) => {
    setError("");
    try {
      await downloadInvoicePdf(bill);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : String(downloadError));
    }
  };

  const downloadAll = async () => {
    setError("");
    setDownloading(true);
    try {
      await downloadBillsZip(bills);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : String(downloadError));
    } finally {
      setDownloading(false);
    }
  };

  const columns = [
    { key: "id", label: "Bill number", render: (bill) => <strong className={styles.billId}>{bill.id}</strong> },
    { key: "customerName", label: "Customer", render: (bill) => bill.customerName },
    { key: "date", label: "Date", render: (bill) => formatDate(bill.date) },
    { key: "total", label: "Amount", render: (bill) => <strong>{formatCurrency(getInvoiceTotals(bill).payable)}</strong> },
    {
      key: "download",
      label: "PDF",
      render: (bill) => (
      <Button size="small" variant="secondary" onClick={() => downloadOne(bill)}>
          <Icon name="download" size={16} /> Download
        </Button>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <section className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>EXPORT CENTER</span>
          <Heading>Take your records with you.</Heading>
          <Text>Prepare polished PDFs for individual invoices or download your full register as a ZIP.</Text>
        </div>
        <Button size="large" disabled={!bills.length || downloading} loading={downloading} onClick={downloadAll}>
          <Icon name="download" size={18} /> Download all as ZIP
        </Button>
      </section>

      <Card className={styles.tip}>
        <span className={styles.tipIcon}><Icon name="receipt" size={20} /></span>
        <div><strong>PDF and ZIP export</strong><Text>Each invoice is generated as a separate PDF. Download all bills to receive one ZIP containing every individual invoice.</Text></div>
      </Card>

      {error && <div className={styles.error} role="alert">{error}</div>}

      <Card className={styles.list}>
        <div className={styles.listHeading}><Heading as="h3">Available bills</Heading><span>{bills.length} total</span></div>
        <Table columns={columns} rows={bills} emptyMessage="There are no bills to download." />
      </Card>
    </div>
  );
};

export default DownloadAllBillsPage;
