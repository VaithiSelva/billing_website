import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import BillDetails from "../../../components/BillDetails/BillDetails";
import Button from "../../../components/Button/Button";
import Heading from "../../../components/Heading/Heading";
import Icon from "../../../components/Icon/Icon";
import Text from "../../../components/Text/Text";
import Toast from "../../../components/Toast/Toast";
import { useInvoiceDownload } from "../../../components/InvoiceDownload/useInvoiceDownload";
import useInvoice from "../../../hooks/useInvoice";
import styles from "./style.module.css";

const ViewBillPage = () => {
  const { billId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { bill, loading, error } = useInvoice(billId);
  const requestInvoiceDownload = useInvoiceDownload();
  const [toastMessage, setToastMessage] = useState(location.state?.toastMessage || "");

  useEffect(() => {
    if (!location.state?.toastMessage) return;
    navigate(location.pathname, { replace: true, state: null });
  }, [location.key, location.pathname, location.state, navigate]);

  return (
    <div className={styles.page}>
      <Toast message={toastMessage} onClose={() => setToastMessage("")} />
      <div className={styles.heading}>
        <div>
          <Heading>Bill details</Heading>
          <Text>{bill ? `Invoice ${bill.id}` : "Review the saved invoice."}</Text>
        </div>
        {bill && (
          <div className={styles.headingActions}>
            <Button variant="secondary" onClick={() => navigate(`/dashboard/bills/${encodeURIComponent(bill.id)}/edit`)}>
              <Icon name="edit" size={16} /> Edit bill
            </Button>
            <Button variant="secondary" onClick={() => navigate("/dashboard/bills")}>All bills</Button>
          </div>
        )}
      </div>
      {loading && <Text role="status">Loading bill details...</Text>}
      {error && <Toast message={error} variant="error" />}
      {bill && (
        <>
          <BillDetails bill={bill} />
          <div className={styles.downloadActions}>
            <Button size="large" onClick={() => requestInvoiceDownload(bill)}>
              <Icon name="download" size={17} /> Download PDF
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default ViewBillPage;
