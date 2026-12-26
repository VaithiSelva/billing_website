import { useCallback, useState } from "react";
import { toast } from "react-toastify";
import { downloadInvoicePdf } from "../../utils/invoicePdf";
import { InvoiceDownloadContext } from "./useInvoiceDownload";

export const InvoiceDownloadProvider = ({ children }) => {
  const [downloadingId, setDownloadingId] = useState(null);
  const requestInvoiceDownload = useCallback(async (bill, language = "en") => {
    if (downloadingId) return;
    const id = String(bill.id || "invoice");
    const toastId = toast.loading("Preparing invoice PDF...");
    setDownloadingId(id);
    try {
      await downloadInvoicePdf(bill, language);
      toast.update(toastId, {
        render: "Invoice PDF downloaded.",
        type: "success",
        isLoading: false,
        autoClose: 4000,
      });
    } catch (downloadError) {
      toast.update(toastId, {
        render: downloadError instanceof Error ? downloadError.message : String(downloadError),
        type: "error",
        isLoading: false,
        autoClose: 5000,
      });
    } finally {
      setDownloadingId(null);
    }
  }, [downloadingId]);

  return (
    <InvoiceDownloadContext.Provider value={{ requestInvoiceDownload, downloadingId }}>
      {children}
    </InvoiceDownloadContext.Provider>
  );
};
