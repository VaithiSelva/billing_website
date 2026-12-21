import { useCallback, useState } from "react";
import Button from "../Button/Button";
import Modal from "../Modal/Modal";
import { downloadInvoicePdf } from "../../utils/invoicePdf";
import styles from "./style.module.css";
import { InvoiceDownloadContext } from "./useInvoiceDownload";

export const InvoiceDownloadProvider = ({ children }) => {
  const [bill, setBill] = useState(null);
  const [downloadingLanguage, setDownloadingLanguage] = useState("");
  const [error, setError] = useState("");
  const downloading = Boolean(downloadingLanguage);

  const requestInvoiceDownload = useCallback((selectedBill) => {
    setError("");
    setBill(selectedBill);
  }, []);

  const closeDialog = () => {
    if (!downloading) setBill(null);
  };

  const downloadInLanguage = async (language) => {
    if (!bill || downloading) return;
    setError("");
    setDownloadingLanguage(language);
    try {
      await downloadInvoicePdf(bill, language);
      setBill(null);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : String(downloadError));
    } finally {
      setDownloadingLanguage("");
    }
  };

  return (
    <InvoiceDownloadContext.Provider value={requestInvoiceDownload}>
      {children}
      {bill && (
        <Modal title="Choose invoice language" onClose={closeDialog} size="small">
          <div className={styles.actions}>
            <Button loading={downloadingLanguage === "en"} disabled={downloadingLanguage === "ta"} onClick={() => downloadInLanguage("en")}>
              English
            </Button>
            <Button
              variant="secondary"
              loading={downloadingLanguage === "ta"}
              disabled={downloadingLanguage === "en"}
              onClick={() => downloadInLanguage("ta")}
            >
              தமிழ்
            </Button>
          </div>
          {error && <p className={styles.error} role="alert">{error}</p>}
        </Modal>
      )}
    </InvoiceDownloadContext.Provider>
  );
};
