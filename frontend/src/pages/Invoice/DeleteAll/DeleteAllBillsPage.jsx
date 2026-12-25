import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import Button from "../../../components/Button/Button";
import Card from "../../../components/Card/Card";
import Heading from "../../../components/Heading/Heading";
import Icon from "../../../components/Icon/Icon";
import Modal from "../../../components/Modal/Modal";
import Text from "../../../components/Text/Text";
import { deleteAllBills } from "../../../redux/billSlice";
import { fetchDashboardSummaryRequest } from "../../../services/api";
import styles from "./style.module.css";

const DeleteAllBillsPage = () => {
  const dispatch = useDispatch();
  const [totalBills, setTotalBills] = useState(0);
  const [loadingCount, setLoadingCount] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchDashboardSummaryRequest()
      .then((summary) => active && setTotalBills(summary.totalInvoices))
      .catch((requestError) => active && setError(requestError instanceof Error ? requestError.message : String(requestError)))
      .finally(() => active && setLoadingCount(false));
    return () => { active = false; };
  }, []);

  const confirmDelete = async () => {
    setError("");
    setDeleting(true);
    try {
      await dispatch(deleteAllBills()).unwrap();
      setTotalBills(0);
      setConfirming(false);
      toast.success("All invoices deleted successfully.");
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.heading}>
        <span className={styles.icon}><Icon name="trash" size={24} /></span>
        <div><Heading>Manage bill records</Heading><Text>Review your current bill count before choosing a bulk action.</Text></div>
      </section>
      {error && !confirming && <Text role="alert">{error}</Text>}

      <Card className={styles.countCard}>
        <div>
          <span className={styles.label}>Total bills in workspace</span>
          <strong className={styles.count}>{loadingCount ? "…" : totalBills}</strong>
          <span className={styles.helper}>This includes every saved customer invoice.</span>
        </div>
        <span className={styles.receipt}><Icon name="receipt" size={30} /></span>
      </Card>

      <Card className={styles.warning}>
        <div className={styles.warningIcon}><Icon name="trash" size={20} /></div>
        <div className={styles.warningCopy}>
          <Heading as="h3">Delete all bills</Heading>
          <Text>This action permanently removes every bill from the current workspace. You’ll be asked to confirm before anything is deleted.</Text>
        </div>
        <Button variant="danger" disabled={!totalBills || loadingCount} onClick={() => setConfirming(true)}>
          Delete all bills
        </Button>
      </Card>

      {!loadingCount && !totalBills && <Text className={styles.empty}>There are no bills in this workspace.</Text>}

      {confirming && (
        <Modal
          title="Delete all bills?"
          onClose={() => setConfirming(false)}
          size="small"
          footer={(
            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => setConfirming(false)}>Keep bills</Button>
              <Button variant="danger" loading={deleting} onClick={confirmDelete}>Yes, delete all</Button>
            </div>
          )}
        >
          <div className={styles.confirm}>
            <Text>You’re about to permanently delete <strong>{totalBills} {totalBills === 1 ? "bill" : "bills"}</strong>. This cannot be undone.</Text>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default DeleteAllBillsPage;
