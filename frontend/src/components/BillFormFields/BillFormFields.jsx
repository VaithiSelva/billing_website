import { Field, FieldArray } from "redux-form";
import FieldInput from "../Field/Field";
import Button from "../Button/Button";
import Icon from "../Icon/Icon";
import Text from "../Text/Text";
import DatePicker from "./DatePicker";
import ProductSelect from "../../pages/Invoice/components/ProductSelect";
import styles from "./style.module.css";

const AccordionSection = ({
  step,
  title,
  description,
  active,
  disabled,
  onOpen,
  children,
}) => (
  <section className={`${styles.section} ${disabled ? styles.disabledSection : ""}`}>
    <button
      className={styles.sectionToggle}
      type="button"
      aria-expanded={active}
      disabled={disabled}
      onClick={() => onOpen(step)}
    >
      <span>
        <span className={styles.stepBadge}>
          <Icon name={["users", "receipt", "dollar"][step]} size={18} />
          <small>STEP {String(step + 1).padStart(2, "0")}</small>
        </span>
        <strong>{title}</strong>
        <em>{description}</em>
      </span>
      {disabled ? <Icon name="lock" size={18} /> : <Icon name="chevron" size={18} />}
    </button>
    <div
      className={`${styles.sectionPanel} ${active ? styles.sectionPanelOpen : ""}`}
      aria-hidden={!active}
    >
      <div className={styles.sectionContent}>{children}</div>
    </div>
  </section>
);

const ProductRows = ({ fields, meta }) => (
  <div className={styles.products}>
    <div className={styles.productHeader} aria-hidden="true">
      <span>Product</span><span>Rate</span><span>Weight / bag</span><span>Bags</span><span>Amount</span><span />
    </div>
    <div className={styles.productList}>
      {fields.map((name, index) => {
        const product = fields.get(index) || {};
        const amount = (Number(product.price) || 0) * (Number(product.weight) || 0);
        return (
          <div className={styles.productRow} key={name}>
            <Field name={`${name}.productName`} component={ProductSelect} label={`Product ${index + 1}`} required />
            <Field name={`${name}.price`} component={FieldInput} type="number" min="0" step="0.01" placeholder="0.00" label="Rate" required />
            <Field name={`${name}.weight`} component={FieldInput} type="number" min="0.01" step="0.01" placeholder="1" label="Weight / bag" required />
            <Field name={`${name}.bags`} component={FieldInput} type="number" min="1" step="1" placeholder="1" label="Bags" required />
            <strong className={styles.productAmount} aria-label={`Product ${index + 1} amount`}>{amount.toFixed(2)}</strong>
            <button
              className={styles.remove}
              type="button"
              aria-label={`Remove product ${index + 1}`}
              disabled={fields.length === 1}
              onClick={() => fields.remove(index)}
            >
              <Icon name="trash" size={18} />
            </button>
          </div>
        );
      })}
    </div>
    {typeof meta.error === "string" && <Text className={styles.arrayError} role="alert">{meta.error}</Text>}
    <Button
      className={styles.addProduct}
      type="button"
      onClick={() => fields.push({ productName: "", weight: 1, bags: 1, price: "" })}
    >
      <Icon name="plus" size={17} /> Add product
    </Button>
  </div>
);

const StepActions = ({ step, loading, onCancel, onBack, onCustomerNext, onProductNext, onFinal }) => (
  <div className={styles.sectionActions}>
    {step === 0 ? (
      <>
        <Button type="button" variant="secondary" onClick={onCancel}>
          <Icon name="close" size={16} /> Cancel
        </Button>
        <Button type="button" loading={loading} onClick={onCustomerNext}>
          Next <Icon name="chevron" size={16} />
        </Button>
      </>
    ) : step === 1 ? (
      <>
        <Button type="button" variant="secondary" onClick={onBack}>
          <Icon name="chevron" size={16} /> Back
        </Button>
        <Button type="button" loading={loading} onClick={onProductNext}>
          Next <Icon name="chevron" size={16} />
        </Button>
      </>
    ) : (
      <>
        <Button type="button" variant="secondary" onClick={onBack}>
          <Icon name="chevron" size={16} /> Back
        </Button>
        <Button type="button" loading={loading} onClick={onFinal}>
          <Icon name="check" size={16} /> Save bill
        </Button>
      </>
    )}
  </div>
);

const BillFormFields = ({
  activeStep,
  loading,
  onOpen,
  onCancel,
  onBack,
  onCustomerNext,
  onProductNext,
  onFinal,
  customerSelector,
}) => (
  <div className={styles.fields}>
    <AccordionSection
      step={0}
      title="Customer Details"
      description="Customer name, address, phone and bill date"
      active={activeStep === 0}
      disabled={false}
      onOpen={onOpen}
    >
      {customerSelector}
      <div className={styles.customerGrid}>
        <Field name="customerName" component={FieldInput} label="Customer name" placeholder="Select a customer" readOnly disabled hideError />
        <Field name="customerAddress" component={FieldInput} label="Customer address" placeholder="Select a customer" readOnly disabled hideError />
        <Field name="customerPhone" component={FieldInput} type="tel" label="Phone number" placeholder="Select a customer" readOnly disabled hideError />
        <Field name="date" component={DatePicker} label="Bill date" disabled />
      </div>
      <StepActions
        step={0}
        loading={loading}
        onCancel={onCancel}
        onCustomerNext={onCustomerNext}
      />
    </AccordionSection>

    <AccordionSection
      step={1}
      title="Product Details"
      description="Rate, weight per bag and bag quantity"
      active={activeStep === 1}
      disabled={false}
      onOpen={onOpen}
    >
      <FieldArray name="products" component={ProductRows} />
      <StepActions
        step={1}
        loading={loading}
        onBack={onBack}
        onProductNext={onProductNext}
      />
    </AccordionSection>

    <AccordionSection
      step={2}
      title="Other Details"
      description="Previous pending amount and transport charge"
      active={activeStep === 2}
      disabled={false}
      onOpen={onOpen}
    >
      <div className={styles.otherGrid}>
        <Field name="previousPending" component={FieldInput} type="number" min="0" step="0.01" label="Previous pending amount" placeholder="0.00" />
        <Field name="transportCharge" component={FieldInput} type="number" min="0" step="0.01" label="Transport charge" placeholder="0.00" />
      </div>
      <StepActions
        step={2}
        loading={loading}
        onBack={onBack}
        onFinal={onFinal}
      />
    </AccordionSection>
  </div>
);

export default BillFormFields;
