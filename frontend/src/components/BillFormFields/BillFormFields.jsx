import { Field, FieldArray } from "redux-form";
import FieldInput from "../Field/Field";
import Button from "../Button/Button";
import Icon from "../Icon/Icon";
import Text from "../Text/Text";
import ProductSelect from "../../pages/Invoice/components/ProductSelect";
import DatePicker from "./DatePicker";
import styles from "./style.module.css";

const StepSection = ({
  step,
  title,
  description,
  children,
}) => (
  <section className={styles.section}>
    <div className={styles.sectionToggle} aria-expanded="true">
      <span>
        <span className={styles.stepBadge}>
          <Icon name={["users", "receipt", "dollar"][step]} size={18} />
          <small>STEP {String(step + 1).padStart(2, "0")}</small>
        </span>
        <strong>{title}</strong>
        <em>{description}</em>
      </span>
    </div>
    <div className={`${styles.sectionPanel} ${styles.sectionPanelOpen}`}>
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
            <Field
              name={`${name}.productId`}
              component={ProductSelect}
              label={`Product ${index + 1}`}
              historicalProductName={product.productId === "historical" ? product.productName : ""}
              required
            />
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
      onClick={() => fields.push({ productId: "", weight: 1, bags: 1, price: "" })}
    >
      <Icon name="plus" size={17} /> Add product
    </Button>
  </div>
);

const BillFormFields = ({
  loading,
  onCancel,
  onFinal,
  customerSelector,
  customerError,
}) => (
  <div className={styles.fields}>
    <StepSection
      step={0}
      title="Customer Details"
      description="Choose the bill date and select a customer"
    >
      <div className={styles.customerGrid}>
        {customerSelector}
        <Field name="date" component={DatePicker} label="Bill date" required clearable={false} />
      </div>
      {customerError && <Text role="alert" className={styles.arrayError}>{customerError}</Text>}
    </StepSection>

    <StepSection
      step={1}
      title="Product Details"
      description="Rate, weight per bag and bag quantity"
    >
      <FieldArray name="products" component={ProductRows} />
    </StepSection>

    <StepSection
      step={2}
      title="Other Details"
      description="Previous pending amount and transport charge"
    >
      <div className={styles.otherGrid}>
        <Field name="previousPending" component={FieldInput} type="number" min="0" step="0.01" label="Previous pending amount" placeholder="0.00" />
        <Field name="transportCharge" component={FieldInput} type="number" min="0" step="0.01" label="Transport charge" placeholder="0.00" />
      </div>
      <div className={styles.sectionActions}>
        <Button type="button" variant="secondary" onClick={onCancel}>
          <Icon name="close" size={16} /> Cancel
        </Button>
        <Button type="button" loading={loading} onClick={onFinal}>
          <Icon name="check" size={16} /> Save bill
        </Button>
      </div>
    </StepSection>
  </div>
);

export default BillFormFields;
