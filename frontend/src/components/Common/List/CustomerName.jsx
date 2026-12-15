import styles from "./customerName.module.css";

const CustomerName = ({ value }) => (
  <span className={styles.customerName}>{value}</span>
);

export default CustomerName;
