import { useCallback } from "react";
import { toast } from "react-toastify";
import { downloadInvoicePdf } from "../../utils/invoicePdf";
import { InvoiceDownloadContext } from "./useInvoiceDownload";

export const InvoiceDownloadProvider = ({ children }) => {
  const requestInvoiceDownload = useCallback(async (bill, language = "en") => {
    try {
      await downloadInvoicePdf(bill, language);
    } catch (downloadError) {
      toast.error(downloadError instanceof Error ? downloadError.message : String(downloadError));
    }
  }, []);

  return (
    <InvoiceDownloadContext.Provider value={requestInvoiceDownload}>
      {children}
    </InvoiceDownloadContext.Provider>
  );
};
