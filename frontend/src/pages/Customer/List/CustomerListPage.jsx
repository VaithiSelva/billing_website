import { useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Button from "../../../components/Button/Button";
import Icon from "../../../components/Icon/Icon";
import Text from "../../../components/Text/Text";
import ListActions from "../../../components/Common/List/ListActions";
import CustomerName from "../../../components/Common/List/CustomerName";
import ListView from "../../../components/Common/List/ListView";
import SearchForm from "../../../components/Common/List/SearchForm";
import { useCustomers } from "../../../hooks/useCustomers";
import CustomerModal from "../components/CustomerModal";
import styles from "../Customer.module.css";
import { deleteCustomerRequest } from "../../../services/api";
import { removeCustomer } from "../../../redux/customerSlice";
import Modal from "../../../components/Modal/Modal";

const CustomerListPage = () => {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    customers,
    pagination,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    error,
  } = useCustomers(search, refreshKey, 15);
  const columns = useMemo(() => [
    { key: "name", label: "Customer", render: (customer) => <CustomerName value={customer.name} /> },
    { key: "phone", label: "Mobile" },
    { key: "address", label: "Address", render: (customer) => customer.address || "-" },
    { key: "total_invoices", label: "Invoices" },
    { key: "total_purchase_minor", label: "Total purchase", render: (customer) => `₹${((customer.total_purchase_minor || 0) / 100).toFixed(2)}` },
    {
      key: "actions",
      label: "Actions",
      render: (customer) => (
        <ListActions actions={[
          { icon: "view", label: `View ${customer.name}`, tooltip: "View", onClick: () => navigate(`/dashboard/customers/${encodeURIComponent(customer.id)}`) },
          { icon: "edit", label: `Edit ${customer.name}`, tooltip: "Edit", onClick: () => navigate(`/dashboard/customers/${encodeURIComponent(customer.id)}?edit=1`) },
          { icon: "trash", label: `Delete ${customer.name}`, tooltip: "Delete", danger: true, onClick: () => setDeleteTarget(customer) },
        ]} />
      ),
    },
  ], [navigate]);

  return (
    <div className={styles.page}>
      {error && <Text role="alert">{error}</Text>}
      <ListView
        title="Customer directory"
        description={`${(pagination.total || 0).toLocaleString("en-IN")} customer${pagination.total === 1 ? "" : "s"} in your workspace`}
        actions={(
          <Button
            className={styles.addCustomerButton}
            aria-label="Add new customer"
            title="Add new customer"
            onClick={() => setModalOpen(true)}
          >
            <Icon name="plus" size={19} /> Add new customer
          </Button>
        )}
        columns={columns}
        data={customers}
        loading={loading}
        emptyMessage="No customers found."
        searchForm={(
          <SearchForm
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput.trim());
            }}
            onClear={() => {
              setSearchInput("");
              setSearch("");
            }}
            searchLabel="Search"
            clearLabel="Clear"
          >
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, mobile, or address"
              aria-label="Search customers"
            />
          </SearchForm>
        )}
        loadMore={!loading && {
          onClick: hasMore ? loadMore : undefined,
          loading: loadingMore,
          summary: `${customers.length.toLocaleString("en-IN")} of ${(pagination.total || 0).toLocaleString("en-IN")} customers`,
          label: "Load more customers",
          loadingLabel: "Loading more customers…",
        }}
      />
      <CustomerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          setRefreshKey((value) => value + 1);
          setSearchInput("");
          setSearch("");
        }}
      />
      {deleteTarget && (
        <Modal
          title="Delete customer?"
          onClose={() => setDeleteTarget(null)}
          size="small"
          footer={(
            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" loading={deleting} onClick={async () => {
                setDeleting(true);
                try {
                  await deleteCustomerRequest(deleteTarget.id);
                  dispatch(removeCustomer(deleteTarget.id));
                  toast.success("Customer deleted successfully.");
                  setDeleteTarget(null);
                } catch (requestError) {
                  toast.error(requestError instanceof Error ? requestError.message : String(requestError));
                } finally {
                  setDeleting(false);
                }
              }}>Delete</Button>
            </div>
          )}
        >
          <Text>Customers with saved invoices cannot be deleted.</Text>
        </Modal>
      )}
    </div>
  );
};

export default CustomerListPage;
