import { createContext, useContext } from "react";

export const InvoiceDownloadContext = createContext(null);

export const useInvoiceDownload = () => {
  const downloadContext = useContext(InvoiceDownloadContext);
  if (!downloadContext) {
    throw new Error("Invoice downloads must be used within InvoiceDownloadProvider.");
  }
  return downloadContext;
};
