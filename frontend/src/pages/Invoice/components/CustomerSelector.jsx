import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { change, formValueSelector } from "redux-form";
import Button from "../../../components/Button/Button";
import Icon from "../../../components/Icon/Icon";
import fieldStyles from "../../../components/BillFormFields/style.module.css";
import CustomerModal from "../../Customer/components/CustomerModal";
import { useCustomers } from "../../../hooks/useCustomers";
import SearchableDropdown from "../../../components/Common/Dropdown/SearchableDropdown";

const CustomerSelector = ({ formName }) => {
  const dispatch = useDispatch();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const {
    customers,
    error,
    loading,
    loadingMore,
    hasMore,
    loadMore,
  } = useCustomers(search);
  const phone = useSelector((state) => formValueSelector(formName)(state, "customerPhone"));
  const visibleCustomers = selectedCustomer && !customers.some((customer) => customer.id === selectedCustomer.id)
    ? [selectedCustomer, ...customers]
    : customers;
  const selectedId = selectedCustomer?.id || customers.find((customer) => customer.phone === phone)?.id || "";

  const selectCustomer = (customer) => {
    setSelectedCustomer(customer || null);
    dispatch(change(formName, "customerName", customer?.name || ""));
    dispatch(change(formName, "customerPhone", customer?.phone || ""));
    dispatch(change(formName, "customerAddress", customer?.address || ""));
  };

  return (
    <div className={fieldStyles.customerSelector}>
      <SearchableDropdown
        label="Existing customer"
        options={visibleCustomers.map((customer) => ({
          value: customer.id,
          label: `${customer.name} - ${customer.phone}`,
        }))}
        value={selectedId}
        onChange={(id) => selectCustomer(visibleCustomers.find((customer) => customer.id === id))}
        onSearchChange={setSearch}
        placeholder="Search customer name or mobile"
        error={error}
        loading={loading}
        loadingMore={loadingMore}
        hasMore={hasMore}
        onLoadMore={loadMore}
      />
      <Button
        className={fieldStyles.customerAddButton}
        type="button"
        variant="secondary"
        onClick={() => setModalOpen(true)}
      >
        <Icon name="plus" size={16} /> Add new customer
      </Button>
      <CustomerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={(customer) => {
          setModalOpen(false);
          selectCustomer(customer);
          setSearch(customer.name);
        }}
      />
    </div>
  );
};

export default CustomerSelector;
