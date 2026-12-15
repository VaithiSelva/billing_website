import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Button from "../../../components/Button/Button";
import Card from "../../../components/Card/Card";
import DashboardMetrics from "../../../components/DashboardMetrics/DashboardMetrics";
import Icon from "../../../components/Icon/Icon";
import ListHeader from "../../../components/Common/List/ListHeader";
import Text from "../../../components/Text/Text";
import { fetchCustomerDashboardRequest, updateCustomerRequest } from "../../../services/api";
import { formatCurrency } from "../../../utils/format";
import CustomerInvoiceHistory from "./CustomerInvoiceHistory";
import dashboardStyles from "../../Dashboard/style.module.css";
import styles from "../Customer.module.css";

const initials = (name = "") => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

const CustomerDetails = ({ customer, editing, form, errors, saving, onChange, onSubmit, onEdit, onCancel }) => (
  <Card className={styles.detailsCard}>
    <div className={styles.detailsHeading}>
      <div><h2>Customer details</h2><p>Contact information for this account.</p></div>
      {!editing && <Button variant="secondary" onClick={onEdit}><Icon name="edit" size={16} /> Edit details</Button>}
    </div>
    {editing ? (
      <form className={`${styles.form} ${styles.editForm}`} onSubmit={onSubmit} noValidate>
        {["name", "phone", "address"].map((key) => (
          <label key={key} className={key === "address" ? styles.addressField : ""}>
            <span>
              {key === "name" ? "Customer name" : key === "phone" ? "Mobile number" : "Address"}
              {key !== "address" && <span className={styles.required}>*</span>}
            </span>
            {key === "address" ? (
              <textarea
                className={errors[key] ? styles.invalidField : ""}
                value={form.address || ""}
                onChange={(event) => onChange(key, event.target.value)}
                rows="3"
                aria-invalid={Boolean(errors[key])}
              />
            ) : (
              <input
                className={errors[key] ? styles.invalidField : ""}
                type={key === "phone" ? "tel" : "text"}
                value={form[key] || ""}
                onChange={(event) => onChange(key, event.target.value)}
                aria-invalid={Boolean(errors[key])}
              />
            )}
            {errors[key] && <span className={styles.fieldError}>{errors[key]}</span>}
          </label>
        ))}
        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button type="submit" loading={saving}>Save changes</Button>
        </div>
      </form>
    ) : (
      <div className={styles.detailGrid}>
        <div className={styles.detailItem}><span>Name</span><strong>{customer?.name || "—"}</strong></div>
        <div className={styles.detailItem}><span>Mobile number</span><strong>{customer?.phone || "—"}</strong></div>
        <div className={styles.detailItem}><span>Address</span><strong>{customer?.address || "—"}</strong></div>
      </div>
    )}
  </Card>
);

const CustomerDashboardPage = () => {
  const { customerId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState(searchParams.get("edit") ? "details" : "dashboard");
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [errors, setErrors] = useState({});
  const [editing, setEditing] = useState(Boolean(searchParams.get("edit")));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchCustomerDashboardRequest(customerId)
      .then((result) => {
        if (!active) return;
        setData(result);
        setForm(result.customer);
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : String(requestError));
      });
    return () => { active = false; };
  }, [customerId]);

  const refreshSummary = async () => {
    try {
      const result = await fetchCustomerDashboardRequest(customerId);
      setData(result);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    }
  };

  const updateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const save = async (event) => {
    event.preventDefault();
    const nextErrors = {
      name: form.name?.trim() ? "" : "Enter a customer name.",
      phone: form.phone?.trim() ? "" : "Enter a mobile number.",
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    setSaving(true);
    setError("");
    try {
      const customer = await updateCustomerRequest(customerId, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      });
      setForm(customer);
      setData((current) => ({ ...current, customer }));
      setEditing(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setSaving(false);
    }
  };

  const summary = data?.summary || {};
  const metrics = [
    { key: "invoices", label: "Total invoices", value: summary.total_invoices || 0, format: (value) => Math.round(value).toLocaleString("en-IN"), icon: "receipt", tone: "bills" },
    { key: "sales", label: "Total sales", value: (summary.total_purchase_minor || 0) / 100, format: formatCurrency, icon: "dollar", tone: "sales" },
    ...[1, 2, 3, 4, 5].map((id) => ({
      key: `product-${id}`,
      label: `Product ${id}`,
      value: summary[`product${id}_weight`] || 0,
      format: (value) => `${Number(value).toFixed(1)} KG`,
      detail: formatCurrency((summary[`product${id}_amount_minor`] || 0) / 100),
    })),
  ];

  return (
    <div className={styles.page}>
      <ListHeader
        title={data?.customer?.name || "Customer"}
        description="Customer overview and invoice history."
        actions={(
          <Button variant="secondary" className={styles.backButton} onClick={() => navigate("/dashboard/customers")}>
            <Icon name="arrowLeft" size={17} /> Back to customers
          </Button>
        )}
      />
      {data?.customer && (
        <section className={styles.customerHero}>
          <div className={styles.avatar} aria-hidden="true">{initials(data.customer.name)}</div>
          <div className={styles.heroInfo}>
            <h2>{data.customer.name}</h2>
            <span><Icon name="users" size={15} /> Customer account</span>
          </div>
          <div className={styles.heroContact}>
            <div><span>Mobile</span><strong>{data.customer.phone}</strong></div>
            <div><span>Address</span><strong>{data.customer.address || "Not provided"}</strong></div>
          </div>
        </section>
      )}
      <div className={styles.tabs} role="tablist" aria-label="Customer sections">
        {["dashboard", "details", "history"].map((name) => (
          <button type="button" role="tab" aria-selected={tab === name} key={name}
            className={tab === name ? styles.tabActive : ""} onClick={() => setTab(name)}>
            {name === "dashboard" ? "Dashboard" : name === "details" ? "Details" : "Invoice history"}
          </button>
        ))}
      </div>
      {error && <Text role="alert">{error}</Text>}
      {tab === "dashboard" && (
        <div className={styles.tabContent}>
          <DashboardMetrics metrics={metrics} label="Customer billing summary" className={dashboardStyles.stats} />
        </div>
      )}
      {tab === "details" && (
        <div className={styles.tabContent}>
          <CustomerDetails
            customer={data?.customer}
            editing={editing}
            form={form}
            errors={errors}
            saving={saving}
            onChange={updateForm}
            onSubmit={save}
            onEdit={() => setEditing(true)}
            onCancel={() => { setEditing(false); setErrors({}); setForm(data?.customer || {}); }}
          />
        </div>
      )}
      {tab === "history" && (
        <div className={styles.tabContent}>
          <CustomerInvoiceHistory customerId={customerId} onDeleted={refreshSummary} />
        </div>
      )}
    </div>
  );
};

export default CustomerDashboardPage;
