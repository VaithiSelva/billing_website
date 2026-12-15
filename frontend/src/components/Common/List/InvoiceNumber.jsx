import styles from "./invoiceNumber.module.css";

const InvoiceNumber = ({ value }) => (
  <span className={styles.invoiceNumber}>{value}</span>
);

export default InvoiceNumber;
