import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import InvoicePreview from "../components/InvoicePreview/InvoicePreview";

const getInvoiceMarkup = (bill) => {
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-10000px";
  container.style.top = "0";
  container.style.width = "794px";
  container.style.backgroundColor = "#ffffff";
  container.innerHTML = renderToStaticMarkup(
    createElement(InvoicePreview, { bill })
  );
  document.body.appendChild(container);
  return { container, element: container.firstElementChild };
};

const triggerDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const createInvoicePdfBlob = async (bill, sourceElement) => {
  let container;
  let element = sourceElement;
  if (!element) {
    const rendered = getInvoiceMarkup(bill);
    container = rendered.container;
    element = rendered.element;
  }

  if (!element) {
    container?.remove();
    throw new Error("Unable to render the invoice preview.");
  }

  try {
    const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
      import("jspdf"),
      import("html2canvas"),
    ]);
    const canvas = await html2canvas(element, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      logging: false,
      windowWidth: sourceElement
        ? document.documentElement.clientWidth
        : Math.max(document.documentElement.clientWidth, element.scrollWidth),
    });

    if (!canvas.width || !canvas.height) {
      throw new Error("The invoice preview is empty and cannot be exported.");
    }

    const pdf = new jsPDF({ format: "a4", unit: "mm" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const scale = Math.min(pageWidth / canvas.width, pageHeight / canvas.height);
    const imageWidth = canvas.width * scale;
    const imageHeight = canvas.height * scale;
    const imageX = (pageWidth - imageWidth) / 2;
    const imageY = (pageHeight - imageHeight) / 2;

    pdf.addImage(canvas.toDataURL("image/png"), "PNG", imageX, imageY, imageWidth, imageHeight);
    return pdf.output("blob");
  } finally {
    container?.remove();
  }
};

export const downloadInvoicePdf = async (bill, sourceElement) => {
  const blob = await createInvoicePdfBlob(bill, sourceElement);
  triggerDownload(blob, `${bill.id || "invoice"}.pdf`);
};

export const downloadBillsZip = async (bills) => {
  if (!bills.length) {
    throw new Error("There are no bills to download.");
  }

  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();

  for (const bill of bills) {
    const blob = await createInvoicePdfBlob(bill);
    zip.file(`${bill.id || "invoice"}.pdf`, blob);
  }

  const archive = await zip.generateAsync({ type: "blob" });
  triggerDownload(archive, "all-bills.zip");
};
