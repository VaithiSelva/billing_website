import { useEffect, useState } from "react";
import { fetchBillRequest } from "../services/api";

const useInvoice = (invoiceNumber) => {
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    fetchBillRequest(invoiceNumber)
      .then((bill) => {
        if (active) setResult({ invoiceNumber, bill, error: "" });
      })
      .catch((requestError) => {
        if (active) {
          setResult({
            invoiceNumber,
            bill: null,
            error: requestError instanceof Error ? requestError.message : String(requestError),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [invoiceNumber]);

  if (result?.invoiceNumber !== invoiceNumber) {
    return { bill: null, loading: true, error: "" };
  }
  return { bill: result.bill, loading: false, error: result.error };
};

export default useInvoice;
