import { formatDate } from "../../utils/format";
import { invoiceShop } from "../../utils/invoiceData";
import { getInvoiceTranslations } from "../../utils/invoiceTranslations";
import styles from "./document.module.css";

const DocumentFrame = ({
  title,
  reference,
  date,
  language = "en",
  pdfMode = false,
  children,
}) => {
  const labels = getInvoiceTranslations(language);

  return (
    <article
      className={`${styles.document} ${pdfMode ? styles.pdfMode : ""} ${language === "ta" ? styles.tamil : ""}`}
      lang={language === "ta" ? "ta" : "en"}
    >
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
            <small>{labels.shopTagline}</small>
            <small>{labels.mobile}: {invoiceShop.mobile}</small>
          </div>
        </div>
        <div className={styles.documentHeading}>
          <span className={styles.eyebrow}>{title}</span>
          <h2>{reference}</h2>
          <span className={styles.date}>{formatDate(date, language === "ta" ? "ta-IN" : "en-US")}</span>
        </div>
      </header>
      {children}
    </article>
  );
};

export default DocumentFrame;
