import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import BillDetails from "../../../components/BillDetails/BillDetails";
import Button from "../../../components/Button/Button";
import Heading from "../../../components/Heading/Heading";
import Icon from "../../../components/Icon/Icon";
import Text from "../../../components/Text/Text";
import { useInvoiceDownload } from "../../../components/InvoiceDownload/useInvoiceDownload";
import useInvoice from "../../../hooks/useInvoice";
import styles from "./style.module.css";

const ViewBillPage = () => {
  const { billId } = useParams();
  const navigate = useNavigate();
  const { bill, loading, error } = useInvoice(billId);
  const requestInvoiceDownload = useInvoiceDownload();

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  return (
    <div className={styles.page}>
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
