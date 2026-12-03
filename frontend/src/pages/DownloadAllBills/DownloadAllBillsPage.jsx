import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import Heading from "../../components/Heading/Heading";
import Icon from "../../components/Icon/Icon";
import Table from "../../components/Table/Table";
import Text from "../../components/Text/Text";
import DatePicker from "../../components/BillFormFields/DatePicker";
import { fetchBills } from "../../redux/billSlice";
import { fetchAllBillsRequest } from "../../services/api";
import { formatCurrency, formatDate } from "../../utils/format";
import { getInvoiceTotals } from "../../utils/invoiceData";
import { downloadBillsZip, downloadInvoicePdf } from "../../utils/invoicePdf";
import styles from "./style.module.css";

const DownloadAllBillsPage = () => {
  const dispatch = useDispatch();
  const bills = useSelector((state) => state.bills.bills);
  const pagination = useSelector((state) => state.bills.pagination);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(fetchBills({ page, limit: 50 }));
  }, [dispatch, page]);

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
      const allBills = await fetchAllBillsRequest();
      await downloadBillsZip(allBills);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : String(downloadError));
    } finally {
      setDownloading(false);
    }
  };

  const downloadForDate = async (invoiceDate) => {
    setError("");
    setDownloading(true);
    try {
      const dateBills = await fetchAllBillsRequest({ date: invoiceDate });
      await downloadBillsZip(dateBills, `invoices-${invoiceDate}.zip`);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : String(downloadError));
    } finally {
      setDownloading(false);
    }
  };

  const downloadPreviousDay = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const previousDate = [
      yesterday.getFullYear(),
      String(yesterday.getMonth() + 1).padStart(2, "0"),
      String(yesterday.getDate()).padStart(2, "0"),
    ].join("-");
    return downloadForDate(previousDate);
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
        <Button size="large" disabled={!pagination.total || downloading} loading={downloading} onClick={downloadAll}>
          <Icon name="download" size={18} /> Download all as ZIP
        </Button>
      </section>

      <Card className={styles.tip}>
        <span className={styles.tipIcon}><Icon name="receipt" size={20} /></span>
        <div><strong>PDF and ZIP export</strong><Text>Each invoice is generated as a separate PDF. Download all bills to receive one ZIP containing every individual invoice.</Text></div>
      </Card>

      {error && <div className={styles.error} role="alert">{error}</div>}

      <Card className={styles.dateExportCard}>
        <div className={styles.dateExportCopy}>
          <strong>Download by date</strong>
          <Text>Export every bill from a selected date as one ZIP file.</Text>
        </div>
        <div className={styles.dateDownloads}>
          <DatePicker
            value={date}
            label="Download by date"
            placeholder="Select export date"
            hideLabel
            onChange={(nextDate) => setDate(nextDate)}
          />
          <Button size="large" variant="secondary" disabled={!date || downloading} loading={downloading} onClick={() => downloadForDate(date)}>
            Download date
          </Button>
          <Button size="large" variant="secondary" disabled={downloading} loading={downloading} onClick={downloadPreviousDay}>
            Previous day
          </Button>
        </div>
      </Card>

      <Card className={styles.list}>
        <div className={styles.listHeading}>
          <div><Heading as="h3">Available bills</Heading><span>{pagination.total} total</span></div>
        </div>
        <Table columns={columns} rows={bills} emptyMessage="There are no bills to download." />
        {pagination.pages > 1 && (
          <div className={styles.pagination}>
            <span>
              Showing {(page - 1) * pagination.limit + 1} to {Math.min(page * pagination.limit, pagination.total)}
              {" "}of {pagination.total}
            </span>
            <div>
              <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</Button>
              <span>Page {page} of {pagination.pages}</span>
              <Button variant="secondary" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default DownloadAllBillsPage;
