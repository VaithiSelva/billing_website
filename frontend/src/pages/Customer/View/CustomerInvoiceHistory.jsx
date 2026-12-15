import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button/Button";
import ListActions from "../../../components/Common/List/ListActions";
import ListView from "../../../components/Common/List/ListView";
import Modal from "../../../components/Modal/Modal";
import SearchableDropdown from "../../../components/Common/Dropdown/SearchableDropdown";
import SearchForm from "../../../components/Common/List/SearchForm";
import Text from "../../../components/Text/Text";
import { INVOICE_SEARCH_OPTIONS } from "../../../constants/invoiceSearchOptions";
import { deleteBill } from "../../../redux/billSlice";
import { fetchBillsRequest } from "../../../services/api";
import { formatCurrency, formatDate } from "../../../utils/format";
import { getInvoiceTotals } from "../../../utils/invoiceData";
import { downloadInvoicePdf } from "../../../utils/invoicePdf";
import styles from "../Customer.module.css";

const EMPTY_HISTORY = { bills: [], pagination: { total: 0 }, nextCursor: null };

const CustomerInvoiceHistory = ({ customerId, onDeleted }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [history, setHistory] = useState(EMPTY_HISTORY);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [searchType, setSearchType] = useState("invoice");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let active = true;
    fetchBillsRequest({ limit: 15, customerId, search: appliedSearch, searchType })
      .then((result) => active && setHistory(result))
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : String(requestError));
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [appliedSearch, customerId, refreshKey, searchType]);

  const loadMore = useCallback(async () => {
    if (!history.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const result = await fetchBillsRequest({
        limit: 15,
        customerId,
        search: appliedSearch,
        searchType,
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
  }, [appliedSearch, customerId, history.nextCursor, loadingMore, searchType]);

  const removeInvoice = async () => {
    setDeleting(true);
    setLoading(true);
    setError("");
    setDeleteError("");
    try {
      await dispatch(deleteBill(deleteTarget.id)).unwrap();
      setDeleteTarget(null);
      setRefreshKey((current) => current + 1);
      onDeleted();
    } catch (requestError) {
      setDeleteError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(() => [
    { key: "id", label: "Invoice" },
    { key: "date", label: "Date", render: (bill) => formatDate(bill.date) },
    { key: "total", label: "Amount", render: (bill) => formatCurrency(getInvoiceTotals(bill).payable) },
    {
      key: "actions",
      label: "Actions",
      render: (bill) => (
        <ListActions actions={[
          { icon: "view", label: `View ${bill.id}`, tooltip: "View", onClick: () => navigate(`/dashboard/bills/${encodeURIComponent(bill.id)}`) },
          { icon: "edit", label: `Edit ${bill.id}`, tooltip: "Edit", onClick: () => navigate(`/dashboard/bills/${encodeURIComponent(bill.id)}/edit`) },
          { icon: "download", label: `Download ${bill.id}`, tooltip: "Download", onClick: () => downloadInvoicePdf(bill).catch((downloadError) => setError(downloadError.message)) },
          { icon: "trash", label: `Delete ${bill.id}`, tooltip: "Delete", danger: true, onClick: () => setDeleteTarget(bill) },
        ]} />
      ),
    },
  ], [navigate]);

  return (
    <>
      {error && <Text role="alert">{error}</Text>}
      <ListView
        title="Invoice history"
        subtitle={`${history.bills.length} of ${history.pagination.total || 0} invoices`}
        columns={columns}
        listData={history.bills}
        loading={loading}
        emptyMessage="No invoices for this customer."
        searchForm={(
          <SearchForm
            filter={(
              <SearchableDropdown
                options={INVOICE_SEARCH_OPTIONS}
                value={searchType}
                onChange={(value) => {
                  setLoading(true);
                  setError("");
                  setSearchInput("");
                  setSearchType(value);
                  if (appliedSearch) setAppliedSearch("");
                }}
                ariaLabel="Search by field"
                placeholder="Choose search field"
              />
            )}
            onSubmit={(event) => {
              event.preventDefault();
              setLoading(true);
              setError("");
              const nextSearch = searchInput.trim();
              if (nextSearch === appliedSearch) setRefreshKey((current) => current + 1);
              else setAppliedSearch(nextSearch);
            }}
            onClear={() => {
              setLoading(true);
              setError("");
              setSearchInput("");
              if (!appliedSearch) setRefreshKey((current) => current + 1);
              else setAppliedSearch("");
            }}
          >
            <input
              type={searchType === "date" ? "date" : "search"}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search invoice history"
              aria-label={searchType === "date" ? "Search by invoice date" : "Search by invoice number"}
            />
          </SearchForm>
        )}
        loadMore={!loading && history.nextCursor && {
          onClick: loadMore,
          loading: loadingMore,
          label: "Load more invoices",
          loadingLabel: "Loading more invoices…",
        }}
      />
      {deleteTarget && (
        <Modal title="Delete this invoice?" onClose={() => setDeleteTarget(null)} size="small">
          <Text>This permanently removes invoice <strong>{deleteTarget.id}</strong>.</Text>
          {deleteError && <Text role="alert">{deleteError}</Text>}
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={removeInvoice}>Delete invoice</Button>
          </div>
        </Modal>
      )}
    </>
  );
};

export default CustomerInvoiceHistory;
