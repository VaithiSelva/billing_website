import { formatDate } from "../../utils/format";
import { invoiceShop } from "../../utils/invoiceData";
import styles from "./document.module.css";

const DocumentFrame = ({
  title,
  reference,
  date,
  pdfMode = false,
  children,
}) => (
  <article className={`${styles.document} ${pdfMode ? styles.pdfMode : ""}`}>
    <header className={styles.header}>
      <div className={styles.brandHeader}>
        <img
          className={styles.logo}
          src={`${import.meta.env.BASE_URL}skr-vegetables-white-logo.png`}
          alt="SKR Vegetables"
        />
        <div className={styles.shopDetails}>
          <strong>{invoiceShop.name}</strong>
          <span>{invoiceShop.businessName}</span>
          <small>{invoiceShop.tagline}</small>
          <small>{invoiceShop.address}</small>
          <small>Mobile: {invoiceShop.mobile}</small>
        </div>
      </div>
      <div className={styles.documentHeading}>
        <span className={styles.eyebrow}>{title}</span>
        <h2>{reference}</h2>
        <span className={styles.date}>{formatDate(date)}</span>
      </div>
    </header>
    {children}
  </article>
);

export default DocumentFrame;
