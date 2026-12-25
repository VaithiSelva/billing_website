import { useState } from "react";
import { toast } from "react-toastify";
import Button from "../../../components/Button/Button";
import Modal from "../../../components/Modal/Modal";
import { createCustomerRequest } from "../../../services/api";
import styles from "../Customer.module.css";

const CustomerModal = ({ open, onClose, onSaved }) => {
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  if (!open) return null;

  const close = () => {
    setForm({ name: "", phone: "", address: "" });
    setFieldErrors({});
    onClose();
  };

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
  };
  const submit = async (event) => {
    event.preventDefault();
    const errors = {
      name: form.name.trim() ? "" : "Enter a customer name.",
      phone: form.phone.trim() ? "" : "Enter a mobile number.",
    };
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    try {
      const customer = await createCustomerRequest({
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      });
      toast.success("Customer created successfully.");
      onSaved(customer);
      setForm({ name: "", phone: "", address: "" });
      setFieldErrors({});
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Add new customer"
      onClose={close}
      size="small"
      footer={(
        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
          <Button type="submit" form="customer-form" loading={saving}>Save customer</Button>
        </div>
      )}
    >
      <form id="customer-form" className={`${styles.form} ${styles.customerModalForm}`} onSubmit={submit} noValidate>
        <label>
          <span>Customer name <span className={styles.required}>*</span></span>
          <input
            className={fieldErrors.name ? styles.invalidField : ""}
            value={form.name}
            onChange={update("name")}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "customer-name-error" : undefined}
            autoComplete="name"
          />
          {fieldErrors.name && <span className={styles.fieldError} id="customer-name-error">{fieldErrors.name}</span>}
        </label>
        <label>
          <span>Mobile number <span className={styles.required}>*</span></span>
          <input
            className={fieldErrors.phone ? styles.invalidField : ""}
            value={form.phone}
            onChange={update("phone")}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={fieldErrors.phone ? "customer-phone-error" : undefined}
            type="tel"
            autoComplete="tel"
          />
          {fieldErrors.phone && <span className={styles.fieldError} id="customer-phone-error">{fieldErrors.phone}</span>}
        </label>
        <label>
          <span>Address</span>
          <textarea
            className={fieldErrors.address ? styles.invalidField : ""}
            value={form.address}
            onChange={update("address")}
            aria-invalid={Boolean(fieldErrors.address)}
            aria-describedby={fieldErrors.address ? "customer-address-error" : undefined}
            rows="3"
            autoComplete="street-address"
          />
          {fieldErrors.address && <span className={styles.fieldError} id="customer-address-error">{fieldErrors.address}</span>}
        </label>
      </form>
    </Modal>
  );
};

export default CustomerModal;
