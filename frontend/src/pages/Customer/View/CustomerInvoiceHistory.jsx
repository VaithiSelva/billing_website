import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Button from "../../../components/Button/Button";
import DatePicker from "../../../components/BillFormFields/DatePicker";
import ListActions from "../../../components/Common/List/ListActions";
import CustomerName from "../../../components/Common/List/CustomerName";
import InvoiceNumber from "../../../components/Common/List/InvoiceNumber";
import ListView from "../../../components/Common/List/ListView";
import Modal from "../../../components/Modal/Modal";
import { useInvoiceDownload } from "../../../components/InvoiceDownload/useInvoiceDownload";
import Dropdown from "../../../components/Common/Dropdown/Dropdown";
import SearchForm from "../../../components/Common/List/SearchForm";
import Text from "../../../components/Text/Text";
import { INVOICE_SEARCH_OPTIONS } from "../../../constants/invoiceSearchOptions";
import { deleteBill } from "../../../redux/billSlice";
import { fetchBillsRequest } from "../../../services/api";
import { formatCurrency, formatDate } from "../../../utils/format";
import { getInvoiceTotals } from "../../../utils/invoiceData";
import styles from "../Customer.module.css";

const EMPTY_HISTORY = { bills: [], pagination: { total: 0 }, nextCursor: null };

const CustomerInvoiceHistory = ({ customerId, customerName, onDeleted }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { requestInvoiceDownload, downloadingId } = useInvoiceDownload();
  const [history, setHistory] = useState(EMPTY_HISTORY);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [searchType, setSearchType] = useState("invoice");
  const [searchInput, setSearchInput] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ search: "", searchType: "invoice" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchBillsRequest({ limit: 15, customerId, ...appliedFilters })
      .then((result) => active && setHistory(result))
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : String(requestError));
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [appliedFilters, customerId]);

  const loadMore = useCallback(async () => {
    if (!history.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const result = await fetchBillsRequest({
        limit: 15,
        customerId,
        ...appliedFilters,
        cursor: history.nextCursor,
      });
      setHistory((current) => ({
        ...result,
        bills: [...current.bills, ...result.bills.filter((bill) => !current.bills.some((item) => item.id === bill.id))],
      }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setLoadingMore(false);
    }
  }, [appliedFilters, customerId, history.nextCursor, loadingMore]);

  const removeInvoice = async () => {
    setDeleting(true);
    setError("");
    try {
      await dispatch(deleteBill(deleteTarget.id)).unwrap();
      setHistory((current) => ({
        ...current,
        bills: current.bills.filter((bill) => bill.id !== deleteTarget.id),
        pagination: {
          ...current.pagination,
          total: Math.max(0, (current.pagination.total || 0) - 1),
        },
      }));
      setDeleteTarget(null);
      toast.success("Invoice deleted successfully.");
      onDeleted();
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(() => [
    { key: "id", label: "Invoice", render: (bill) => <InvoiceNumber value={bill.id} /> },
    { key: "customerName", label: "Customer", render: () => <CustomerName value={customerName || "-"} /> },
    { key: "date", label: "Date", render: (bill) => formatDate(bill.date) },
    { key: "total", label: "Amount", render: (bill) => formatCurrency(getInvoiceTotals(bill).payable) },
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
  ], [customerName, downloadingId, navigate, requestInvoiceDownload]);

  return (
    <>
      {error && <Text role="alert">{error}</Text>}
      <ListView
        title="Invoice history"
        subtitle={`${(history.pagination.total || 0).toLocaleString("en-IN")} invoice${history.pagination.total === 1 ? "" : "s"} for this customer`}
        columns={columns}
        listData={history.bills}
        loading={loading}
        emptyMessage="No invoices for this customer."
        searchForm={(
          <SearchForm
            filter={(
              <Dropdown
                value={searchType}
                onChange={(value) => {
                  setError("");
                  setSearchInput("");
                  setSearchType(value);
                }}
                aria-label="Search by field"
              >
                {INVOICE_SEARCH_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </Dropdown>
            )}
            onSubmit={(event) => {
              event.preventDefault();
              setLoading(true);
              setError("");
              const nextSearch = searchInput.trim();
              const nextFilters = { search: nextSearch, searchType };
              if (nextFilters.search === appliedFilters.search
                && nextFilters.searchType === appliedFilters.searchType) {
                setRefreshKey((current) => current + 1);
              } else {
                setAppliedFilters(nextFilters);
              }
            }}
            onClear={() => {
              setLoading(true);
              setError("");
              setSearchInput("");
              if (appliedFilters.search) {
                setAppliedFilters({ search: "", searchType });
              } else {
                setRefreshKey((current) => current + 1);
              }
            }}
          >
            {searchType === "date" ? (
              <DatePicker
                value={searchInput}
                onChange={setSearchInput}
                placeholder="Select invoice date"
                hideLabel
                clearable={false}
              />
            ) : (
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search invoice history"
                aria-label="Search by invoice number"
              />
            )}
          </SearchForm>
        )}
        loadMore={!loading && {
          onClick: history.nextCursor ? loadMore : undefined,
          loading: loadingMore,
          summary: `${history.bills.length.toLocaleString("en-IN")} of ${(history.pagination.total || 0).toLocaleString("en-IN")} invoices`,
          label: "Load more invoices",
          loadingLabel: "Loading more invoices…",
        }}
      />
      {deleteTarget && (
        <Modal
          title="Delete this invoice?"
          onClose={() => setDeleteTarget(null)}
          size="small"
          footer={(
            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" loading={deleting} onClick={removeInvoice}>Delete invoice</Button>
            </div>
          )}
        >
          <Text>This permanently removes invoice <strong>{deleteTarget.id}</strong>.</Text>
        </Modal>
      )}
    </>
  );
};

export default CustomerInvoiceHistory;
