import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { change, Field, formValueSelector, reduxForm } from "redux-form";
import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import FieldInput from "../../components/Field/Field";
import Heading from "../../components/Heading/Heading";
import Icon from "../../components/Icon/Icon";
import Modal from "../../components/Modal/Modal";
import Table from "../../components/Table/Table";
import Text from "../../components/Text/Text";
import DatePicker from "../../components/BillFormFields/DatePicker";
import { deleteBill, fetchBills } from "../../redux/billSlice";
import { formatCurrency, formatDate } from "../../utils/format";
import { getInvoiceTotals } from "../../utils/invoiceData";
import styles from "./style.module.css";

const selectFilters = formValueSelector("billFilters");

const ViewAllBillsPageView = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const bills = useSelector((state) => state.bills.bills);
  const pagination = useSelector((state) => state.bills.pagination);
  const search = useSelector((state) => selectFilters(state, "search") || "");
  const date = useSelector((state) => selectFilters(state, "date") || "");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dispatch(fetchBills({ page, limit: 50, search, date }));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [date, dispatch, page, search]);

  const confirmDelete = async () => {
    setDeleteError("");
    setDeleting(true);
    try {
      await dispatch(deleteBill(deleteTarget.id)).unwrap();
      if (bills.length === 1 && page > 1) setPage((current) => current - 1);
      setDeleteTarget(null);
    } catch (requestError) {
      setDeleteError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: "id", label: "Bill number", render: (bill) => <strong className={styles.billId}>{bill.id}</strong> },
    { key: "customerName", label: "Customer", render: (bill) => <div className={styles.customer}><strong>{bill.customerName}</strong><span>{bill.customerPhone}</span></div> },
    { key: "date", label: "Date", render: (bill) => formatDate(bill.date) },
    { key: "products", label: "Items", render: (bill) => `${(bill.products || []).length} ${(bill.products || []).length === 1 ? "item" : "items"}` },
    { key: "total", label: "Amount", render: (bill) => <strong>{formatCurrency(getInvoiceTotals(bill).payable)}</strong> },
    {
      key: "actions",
      label: "Actions",
      render: (bill) => (
        <div className={styles.rowActions}>
          <button type="button" aria-label={`View ${bill.id}`} title="View bill" onClick={() => navigate(`/dashboard/bills/${encodeURIComponent(bill.id)}`)}>
            <Icon name="view" size={17} />
          </button>
          <button type="button" aria-label={`Edit ${bill.id}`} title="Edit bill" onClick={() => navigate(`/dashboard/bills/${encodeURIComponent(bill.id)}/edit`)}>
            <Icon name="edit" size={17} />
          </button>
          <button type="button" aria-label={`Delete ${bill.id}`} title="Delete bill" onClick={() => setDeleteTarget(bill)}>
            <Icon name="trash" size={17} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <div><Heading>All bills</Heading><Text>{pagination.total} invoice{pagination.total === 1 ? "" : "s"} in your workspace</Text></div>
      </div>
      <Card className={styles.listCard}>
        <div className={styles.filters}>
          <div className={styles.search}>
            <Icon name="search" size={18} />
            <Field name="search" component={FieldInput} type="search" placeholder="Search bills or customers" label="Search bills" onChange={() => setPage(1)} />
          </div>
          <div className={styles.dateFilter}>
            <DatePicker
              value={date}
              label="Filter by date"
              placeholder="Select date"
              hideLabel
              onChange={(nextDate) => {
                dispatch(change("billFilters", "date", nextDate));
                setPage(1);
              }}
            />
          </div>
        </div>
        <Table columns={columns} rows={bills} emptyMessage="No bills match your search." />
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
      {deleteTarget && (
        <Modal title="Delete this bill?" onClose={() => setDeleteTarget(null)} size="small">
          <Text className={styles.confirmText}>This will permanently remove bill <strong>{deleteTarget.id}</strong> from this workspace.</Text>
          {deleteError && <Text role="alert">{deleteError}</Text>}
          <div className={styles.modalActions}>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>Delete bill</Button>
          </div>
        </Modal>
      )}
    </div>
  );
};

const ViewAllBillsPage = reduxForm({
  form: "billFilters",
  initialValues: { search: "", date: "" },
})(ViewAllBillsPageView);

export default ViewAllBillsPage;
