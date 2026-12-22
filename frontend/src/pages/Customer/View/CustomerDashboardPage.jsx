import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import AnimatedValue from "../../../components/AnimatedValue/AnimatedValue";
import Button from "../../../components/Button/Button";
import Card from "../../../components/Card/Card";
import Icon from "../../../components/Icon/Icon";
import { PRODUCTS } from "../../../constants/products";
import { fetchCustomerDashboardRequest, updateCustomerRequest } from "../../../services/api";
import { formatCurrency } from "../../../utils/format";
import CustomerInvoiceHistory from "./CustomerInvoiceHistory";
import dashboardStyles from "../../Dashboard/style.module.css";
import styles from "../Customer.module.css";

const initials = (name = "") => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
const formatInvoiceCount = (value) => Math.round(value).toLocaleString("en-IN");
const formatWeight = (value) => `${(Number(value) || 0).toLocaleString("en-IN", {
  maximumFractionDigits: 2,
})} KG`;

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
      toast.success("Customer details updated successfully.");
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setSaving(false);
    }
  };

  const summary = data?.summary || {};
  const invoiceCount = Number(summary.total_invoices) || 0;
  const sales = (Number(summary.total_purchase_minor) || 0) / 100;
  const products = PRODUCTS.map((product) => ({
    ...product,
    amount: (Number(summary[`product${product.id}_amount_minor`]) || 0) / 100,
    weight: Number(summary[`product${product.id}_weight`]) || 0,
  })).sort((first, second) => second.amount - first.amount);
  const productSalesTotal = products.reduce((total, product) => total + product.amount, 0);
  const metrics = [
    { key: "sales", label: "Total sales", value: sales, format: formatCurrency, detail: "Across this customer’s bills", icon: "dollar", tone: "sales" },
    { key: "invoices", label: "Total invoices", value: invoiceCount, format: formatInvoiceCount, detail: "Bills from this customer", icon: "receipt", tone: "bills" },
    { key: "average", label: "Average invoice", value: invoiceCount ? sales / invoiceCount : 0, format: formatCurrency, detail: "Average bill value", icon: "sparkle", tone: "average" },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.customerPageHeader}>
        <div>
          <span className={styles.pageEyebrow}>CUSTOMER WORKSPACE</span>
          <h1>Customer account</h1>
          <p>Review billing activity, manage details, and browse invoices.</p>
        </div>
        <Button variant="secondary" className={styles.backButton} onClick={() => navigate("/dashboard/customers")}>
          <Icon name="arrowLeft" size={17} /> Back to customers
        </Button>
      </header>
      {data?.customer && (
        <section className={styles.customerHero}>
          <div className={styles.customerIdentity}>
            <div className={styles.avatar} aria-hidden="true">{initials(data.customer.name)}</div>
            <div className={styles.heroInfo}>
              <span className={styles.identityEyebrow}><Icon name="users" size={15} /> CUSTOMER ACCOUNT</span>
              <h2>{data.customer.name}</h2>
            </div>
          </div>
          <div className={styles.heroContact}>
            <div className={styles.contactCard}>
              <span>Mobile number</span>
              <strong>{data.customer.phone || "Not provided"}</strong>
            </div>
            <div className={styles.contactCard}>
              <span>Address</span>
              <strong>{data.customer.address || "Not provided"}</strong>
            </div>
          </div>
        </section>
      )}
      <nav className={styles.tabs} role="tablist" aria-label="Customer sections">
        {[
          { id: "dashboard", label: "Overview", icon: "dashboard" },
          { id: "details", label: "Details", icon: "users" },
          { id: "history", label: "Invoice history", icon: "receipt" },
        ].map((item) => (
          <button
            type="button"
            role="tab"
            id={`customer-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`customer-panel-${item.id}`}
            key={item.id}
            className={tab === item.id ? styles.tabActive : ""}
            onClick={() => setTab(item.id)}
          >
            <Icon name={item.icon} size={17} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      {error && <div className={dashboardStyles.errorMessage} role="alert"><Icon name="info" size={18} />{error}</div>}
      {tab === "dashboard" && data && (
        <div className={styles.tabContent} role="tabpanel" id="customer-panel-dashboard" aria-labelledby="customer-tab-dashboard" tabIndex={0}>
          <section className={dashboardStyles.metricGrid} aria-label="Customer billing summary">
            {metrics.map((metric, index) => (
              <article
                className={dashboardStyles.metricCard}
                key={metric.key}
                style={{ animationDelay: `${index * 65}ms` }}
              >
                <div className={`${dashboardStyles.metricIcon} ${dashboardStyles[metric.tone]}`}>
                  <Icon name={metric.icon} size={20} />
                </div>
                <span className={dashboardStyles.metricLabel}>{metric.label}</span>
                <strong className={dashboardStyles.metricValue}>
                  <AnimatedValue value={metric.value} format={metric.format} />
                </strong>
                <span className={dashboardStyles.metricDetail}>{metric.detail}</span>
                <span className={dashboardStyles.metricAccent} aria-hidden="true" />
              </article>
            ))}
          </section>
          <section className={dashboardStyles.productSection} aria-labelledby="customer-product-performance-title">
            <div className={dashboardStyles.sectionHeading}>
              <div>
                <span className={dashboardStyles.sectionEyebrow}>CATALOG PERFORMANCE</span>
                <h2 id="customer-product-performance-title">Product sales</h2>
                <p>Product quantities and revenue for this customer.</p>
              </div>
              <span className={dashboardStyles.productCount}>{products.length} PRODUCTS</span>
            </div>
            <div className={dashboardStyles.productGrid}>
              {products.map((product, index) => {
                const share = productSalesTotal > 0 ? Math.min(100, (product.amount / productSalesTotal) * 100) : 0;
                return (
                  <article
                    className={`${dashboardStyles.productCard} ${dashboardStyles[`productTone${index % 5}`]}`}
                    key={product.id}
                  >
                    <div className={dashboardStyles.productCardTop}>
                      <span className={dashboardStyles.productIcon}><Icon name="trend" size={18} /></span>
                      <span className={dashboardStyles.productRank}>{String(index + 1).padStart(2, "0")}</span>
                    </div>
                    <span className={dashboardStyles.productName}>{product.name}</span>
                    <strong className={dashboardStyles.productAmount}>{formatCurrency(product.amount)}</strong>
                    <div
                      className={dashboardStyles.productProgress}
                      role="progressbar"
                      aria-label={`${product.name} share of customer product sales`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(share)}
                    >
                      <span style={{ width: `${share}%` }} />
                    </div>
                    <div className={dashboardStyles.productFoot}>
                      <span>{formatWeight(product.weight)} sold</span>
                      <strong>{Math.round(share)}%</strong>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}
      {tab === "details" && data && (
        <div className={styles.tabContent} role="tabpanel" id="customer-panel-details" aria-labelledby="customer-tab-details" tabIndex={0}>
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
      {tab === "history" && data && (
        <div className={styles.tabContent} role="tabpanel" id="customer-panel-history" aria-labelledby="customer-tab-history" tabIndex={0}>
          <CustomerInvoiceHistory
            customerId={customerId}
            customerName={data?.customer?.name}
            onDeleted={refreshSummary}
          />
        </div>
      )}
    </div>
  );
};

export default CustomerDashboardPage;
