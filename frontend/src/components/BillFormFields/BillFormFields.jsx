import { Field, FieldArray } from "redux-form";
import FieldInput from "../Field/Field";
import Button from "../Button/Button";
import Heading from "../Heading/Heading";
import Icon from "../Icon/Icon";
import Text from "../Text/Text";
import styles from "./style.module.css";

const ProductRows = ({ fields, meta }) => (
  <div className={styles.products}>
    <div className={styles.sectionHeading}>
      <div><Heading as="h3">Products</Heading><Text>Enter a rate, weight per bag, and bag count.</Text></div>
      <Button type="button" variant="secondary" size="small" onClick={() => fields.push({ productName: "", weight: 1, bags: 1, price: "" })}>
        <Icon name="plus" size={16} /> Add product
      </Button>
    </div>
    <div className={styles.productHeader}><span>Product</span><span>Rate</span><span>Weight / bag</span><span>Bags</span><span>Amount</span><span /></div>
    {fields.map((name, index) => {
      const product = fields.get(index) || {};
      const amount = (Number(product.price) || 0) * (Number(product.weight) || 0) * (Number(product.bags) || 0);
      return (
        <div className={styles.productRow} key={name}>
          <Field name={`${name}.productName`} component={FieldInput} placeholder="e.g. Rice" label={`Product ${index + 1}`} required />
          <Field name={`${name}.price`} component={FieldInput} type="number" min="0" step="0.01" placeholder="0.00" label="Rate" required />
          <Field name={`${name}.weight`} component={FieldInput} type="number" min="0.01" step="0.01" placeholder="1" label="Weight / bag" required />
          <Field name={`${name}.bags`} component={FieldInput} type="number" min="1" step="1" placeholder="1" label="Bags" required />
          <strong className={styles.productAmount} aria-label={`Product ${index + 1} amount`}>{amount.toFixed(2)}</strong>
          <button className={styles.remove} type="button" aria-label={`Remove product ${index + 1}`} disabled={fields.length === 1} onClick={() => fields.remove(index)}>
            <Icon name="trash" size={17} />
          </button>
        </div>
      );
    })}
    {meta.error && <Text className={styles.arrayError} role="alert">{meta.error}</Text>}
  </div>
);

const BillFormFields = () => (
  <div className={styles.fields}>
    <section className={styles.section}>
      <div className={styles.sectionHeading}><div><Heading as="h3">Customer details</Heading><Text>Who is this invoice for?</Text></div></div>
      <div className={styles.customerGrid}>
        <Field name="customerName" component={FieldInput} label="Customer name" placeholder="Full name" required />
        <Field name="customerAddress" component={FieldInput} label="Customer address" placeholder="Street, city, postal code" required />
        <Field name="customerPhone" component={FieldInput} type="tel" label="Phone number" placeholder="+1 (555) 000-0000" required />
        <Field name="date" component={FieldInput} type="date" label="Bill date" required />
      </div>
    </section>
    <FieldArray name="products" component={ProductRows} />
    <section className={styles.pending}>
      <Field name="previousPending" component={FieldInput} type="number" min="0" step="0.01" label="Previous pending amount" placeholder="0.00" />
      <Field name="transportCharge" component={FieldInput} type="number" min="0" step="0.01" label="Transport charge" placeholder="0.00" />
    </section>
  </div>
);

export default BillFormFields;
