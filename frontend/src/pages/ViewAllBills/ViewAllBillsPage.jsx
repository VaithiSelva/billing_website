import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Field, formValueSelector, initialize, reduxForm, SubmissionError } from "redux-form";
import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import FieldInput from "../../components/Field/Field";
import Heading from "../../components/Heading/Heading";
import Icon from "../../components/Icon/Icon";
import Modal from "../../components/Modal/Modal";
import Table from "../../components/Table/Table";
import BillFormFields from "../../components/BillFormFields/BillFormFields";
import Text from "../../components/Text/Text";
import { deleteBill, fetchBills, updateBill } from "../../redux/billSlice";
import { formatCurrency, formatDate } from "../../utils/format";
import { getInvoiceTotals } from "../../utils/invoiceData";
import validateBill from "../../utils/validateBill";
import styles from "./style.module.css";

const selectFilters = formValueSelector("billFilters");
const selectEditProducts = formValueSelector("editBill");

const getEditValues = (bill) => ({
  ...bill,
  customerAddress: bill.customerAddress || "",
  previousPending: Number(bill.previousPending) || 0,
  transportCharge: Number(bill.transportCharge) || 0,
  products: bill.products.map((product) => ({
    ...product,
    weight: product.weight ?? 1,
    bags: product.bags ?? product.quantity ?? 1,
    price: product.price ?? product.rate ?? 0,
  })),
});

const BillEditorView = ({ bill, onClose, handleSubmit, invalid, submitting, error }) => {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(initialize("editBill", getEditValues(bill)));
  }, [bill, dispatch]);

  const products = useSelector((state) => selectEditProducts(state, "products") || []);
  const productTotal = products.reduce(
    (sum, product) => sum + (Number(product?.price) || 0)
      * (Number(product?.weight) || 1) * (Number(product?.bags ?? product?.quantity) || 1),
    0,
  );
  const previousPending = Number(useSelector((state) => selectEditProducts(state, "previousPending"))) || 0;
  const transportCharge = Number(useSelector((state) => selectEditProducts(state, "transportCharge"))) || 0;
  const total = productTotal + previousPending + transportCharge;
  const submit = async (values) => {
    const billTotal = values.products.reduce(
      (sum, product) => sum + Number(product.price) * Number(product.weight) * Number(product.bags),
      0,
    );
    const transportCharge = Number(values.transportCharge) || 0;
    const updatedBill = {
      id: bill.id,
      customerName: values.customerName.trim(),
      customerAddress: values.customerAddress.trim(),
      customerPhone: values.customerPhone.trim(),
      date: values.date,
      products: values.products.map((product) => ({
        productName: product.productName.trim(),
        weight: Number(product.weight),
        bags: Number(product.bags),
        price: Number(product.price),
        rate: Number(product.price),
        amount: Number(product.weight) * Number(product.bags) * Number(product.price),
      })),
      previousPending: Number(values.previousPending) || 0,
      transportCharge,
      currentBillAmount: billTotal,
      totalPayable: (Number(values.previousPending) || 0) + transportCharge + billTotal,
      subtotal: billTotal,
      total: billTotal,
    };
    try {
      await dispatch(updateBill(updatedBill)).unwrap();
      onClose();
    } catch (requestError) {
      throw new SubmissionError({
        _error: requestError instanceof Error ? requestError.message : String(requestError),
      });
    }
  };

  return (
    <form className={styles.editForm} onSubmit={handleSubmit(submit)} noValidate>
      <BillFormFields />
      <div className={styles.editTotal}><span>Grand total</span><strong>{formatCurrency(total)}</strong></div>
      {error && <Text role="alert">{error}</Text>}
      <div className={styles.modalActions}>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={invalid} loading={submitting}><Icon name="check" size={16} /> Save changes</Button>
      </div>
    </form>
  );
};

const BillEditor = reduxForm({
  form: "editBill",
  enableReinitialize: true,
  validate: validateBill,
})(BillEditorView);

const ViewAllBillsPageView = () => {
  const dispatch = useDispatch();
  const bills = useSelector((state) => state.bills.bills);
  const pagination = useSelector((state) => state.bills.pagination);
  const search = useSelector((state) => selectFilters(state, "search") || "");
  const date = useSelector((state) => selectFilters(state, "date") || "");
  const [page, setPage] = useState(1);
  const [viewBill, setViewBill] = useState(null);
  const [editBill, setEditBill] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dispatch(fetchBills({ page, limit: 50, search, date }));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [date, dispatch, page, search]);

  const openEditor = (bill) => setEditBill(bill);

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
    { key: "products", label: "Items", render: (bill) => `${bill.products.length} ${bill.products.length === 1 ? "item" : "items"}` },
    { key: "total", label: "Amount", render: (bill) => <strong>{formatCurrency(getInvoiceTotals(bill).payable)}</strong> },
    {
      key: "actions",
      label: "Actions",
      render: (bill) => (
        <div className={styles.rowActions}>
          <button type="button" aria-label={`View ${bill.id}`} title="View bill" onClick={() => setViewBill(bill)}><Icon name="view" size={17} /></button>
          <button type="button" aria-label={`Edit ${bill.id}`} title="Edit bill" onClick={() => openEditor(bill)}><Icon name="edit" size={17} /></button>
          <button type="button" aria-label={`Delete ${bill.id}`} title="Delete bill" onClick={() => setDeleteTarget(bill)}><Icon name="trash" size={17} /></button>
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
            <Icon name="calendar" size={17} />
            <Field name="date" component={FieldInput} type="date" label="Filter by date" onChange={() => setPage(1)} />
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

      {viewBill && (
        <Modal title={`Bill ${viewBill.id}`} onClose={() => setViewBill(null)} size="large">
          <BillDetails bill={viewBill} />
        </Modal>
      )}
      {editBill && (
        <Modal title={`Edit ${editBill.id}`} onClose={() => setEditBill(null)} size="large">
          <BillEditor
            bill={editBill}
            initialValues={getEditValues(editBill)}
            onClose={() => setEditBill(null)}
          />
        </Modal>
      )}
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

const BillDetails = ({ bill }) => (
  <div className={styles.details}>
    <div className={styles.detailGrid}>
      <div><span>Customer</span><strong>{bill.customerName}</strong></div>
      <div><span>Customer address</span><strong>{bill.customerAddress || "—"}</strong></div>
      <div><span>Phone number</span><strong>{bill.customerPhone}</strong></div>
      <div><span>Bill date</span><strong>{formatDate(bill.date)}</strong></div>
    </div>
    <div className={styles.detailItems}>
      {bill.products.map((product, index) => (
        <div className={styles.detailItem} key={`${product.productName}-${index}`}>
          <span>{product.productName}<small>
            Rate {formatCurrency(product.price ?? product.rate)} · {product.weight ?? 1} weight × {product.bags ?? product.quantity ?? 1} bags
          </small></span>
          <strong>{formatCurrency(product.amount ?? (Number(product.price ?? product.rate) || 0) * (Number(product.weight) || 1) * (Number(product.bags ?? product.quantity) || 1))}</strong>
        </div>
      ))}
    </div>
    <div className={styles.detailTotal}>
      <span>Previous pending</span><strong>{formatCurrency(bill.previousPending)}</strong>
      <span>Current bill</span><strong>{formatCurrency(bill.currentBillAmount ?? bill.total)}</strong>
      <span>Transport charge</span><strong>{formatCurrency(bill.transportCharge)}</strong>
      <span>Total amount payable</span><strong>{formatCurrency(bill.totalPayable ?? bill.total)}</strong>
    </div>
  </div>
);

const ViewAllBillsPage = reduxForm({
  form: "billFilters",
  initialValues: { search: "", date: "" },
})(ViewAllBillsPageView);

export default ViewAllBillsPage;
