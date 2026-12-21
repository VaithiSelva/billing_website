import { createContext, useContext } from "react";

export const InvoiceDownloadContext = createContext(null);

export const useInvoiceDownload = () => {
  const requestInvoiceDownload = useContext(InvoiceDownloadContext);
  if (!requestInvoiceDownload) {
    throw new Error("Invoice downloads must be used within InvoiceDownloadProvider.");
  }
  return requestInvoiceDownload;
};
