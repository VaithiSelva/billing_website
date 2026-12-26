import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Button from "../../../components/Button/Button";
import Modal from "../../../components/Modal/Modal";
import Text from "../../../components/Text/Text";
import DatePicker from "../../../components/BillFormFields/DatePicker";
import Dropdown from "../../../components/Common/Dropdown/Dropdown";
import InvoiceNumber from "../../../components/Common/List/InvoiceNumber";
import ListActions from "../../../components/Common/List/ListActions";
import SearchForm from "../../../components/Common/List/SearchForm";
import ListView from "../../../components/Common/List/ListView";
import { useInvoiceDownload } from "../../../components/InvoiceDownload/useInvoiceDownload";
import { deleteBill, fetchBills, loadMoreBills } from "../../../redux/billSlice";
import { formatCurrency, formatDate } from "../../../utils/format";
import { getInvoiceTotals } from "../../../utils/invoiceData";
import { ALL_BILL_SEARCH_OPTIONS } from "../../../constants/invoiceSearchOptions";
import styles from "./style.module.css";

const ViewAllBillsPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { requestInvoiceDownload, downloadingId } = useInvoiceDownload();
  const bills = useSelector((state) => state.bills.bills);
  const pagination = useSelector((state) => state.bills.pagination);
  const nextCursor = useSelector((state) => state.bills.nextCursor);
  const billsLoading = useSelector((state) => state.bills.loading);
  const loadingMore = useSelector((state) => state.bills.loadingMore);
  const billsError = useSelector((state) => state.bills.error);
  const [searchType, setSearchType] = useState("customer");
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState({ search: "", searchType: "customer", date: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const listLoading = billsLoading && !loadingMore;

  useEffect(() => {
    dispatch(fetchBills({ limit: 15, ...applied }));
  }, [applied, dispatch]);

  const searchBills = (event) => {
    event.preventDefault();
    setApplied({ search, searchType, date: "" });
  };

  const clearSearch = () => {
    setSearch("");
    setSearchType("customer");
    setApplied({ search: "", searchType: "customer", date: "" });
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await dispatch(deleteBill(deleteTarget.id)).unwrap();
      toast.success("Invoice deleted successfully.");
      setDeleteTarget(null);
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: "id", label: "Invoice", render: (bill) => <InvoiceNumber value={bill.id} /> },
    { key: "customerName", label: "Customer", render: (bill) => bill.customerName },
    { key: "date", label: "Date", render: (bill) => formatDate(bill.date) },
    { key: "total", label: "Amount", render: (bill) => <strong>{formatCurrency(getInvoiceTotals(bill).payable)}</strong> },
    {
      key: "actions",
      label: "Actions",
      render: (bill) => (
        <ListActions actions={[
          { icon: "view", label: `View ${bill.id}`, tooltip: "View", onClick: () => navigate(`/dashboard/bills/${encodeURIComponent(bill.id)}`) },
          { icon: "edit", label: `Edit ${bill.id}`, tooltip: "Edit", onClick: () => navigate(`/dashboard/bills/${encodeURIComponent(bill.id)}/edit`) },
          {
            icon: "download",
            label: `Download ${bill.id}`,
            tooltip: "Download",
            loading: downloadingId === String(bill.id),
            disabled: Boolean(downloadingId) && downloadingId !== String(bill.id),
            onClick: () => requestInvoiceDownload(bill),
          },
          { icon: "trash", label: `Delete ${bill.id}`, tooltip: "Delete", danger: true, onClick: () => setDeleteTarget(bill) },
        ]} />
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.invoiceList}>
        <ListView
          title="Invoice records"
          description={`${pagination.total} invoice${pagination.total === 1 ? "" : "s"} in your workspace`}
          columns={columns}
          data={bills}
          loading={listLoading}
          emptyMessage="No invoices match your search."
          searchForm={(
            <SearchForm
              filter={(
                <Dropdown
                  value={searchType}
                  onChange={(value) => {
                    setSearchType(value);
                    setSearch("");
                  }}
                  aria-label="Search by field"
                >
                  {ALL_BILL_SEARCH_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </Dropdown>
              )}
              onSubmit={searchBills}
              onClear={clearSearch}
            >
              {searchType === "date" ? (
                <DatePicker
                  value={search}
                  onChange={setSearch}
                  placeholder="Select invoice date"
                  hideLabel
                  clearable={true}
                />
              ) : (
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={searchType === "customer" ? "Search customer name" : "Search invoice number"}
                  aria-label={searchType === "customer" ? "Search customer name" : "Search invoice number"}
                />
              )}
            </SearchForm>
          )}
          loadMore={!listLoading && {
            onClick: nextCursor
              ? () => dispatch(loadMoreBills({ limit: 15, cursor: nextCursor, ...applied }))
              : undefined,
            loading: loadingMore,
            summary: `${bills.length.toLocaleString("en-IN")} of ${(pagination.total || 0).toLocaleString("en-IN")} invoices`,
            label: "Load more invoices",
            loadingLabel: "Loading more invoices…",
          }}
        />
      </div>
      {billsError && <Text role="alert">{billsError}</Text>}
      {deleteTarget && (
        <Modal
          title="Delete this invoice?"
          onClose={() => setDeleteTarget(null)}
          size="small"
          footer={(
            <div className={styles.modalActions}>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" loading={deleting} onClick={confirmDelete}>Delete invoice</Button>
            </div>
          )}
        >
          <Text className={styles.confirmText}>This permanently removes invoice <strong>{deleteTarget.id}</strong>.</Text>
        </Modal>
      )}
    </div>
  );
};

export default ViewAllBillsPage;
