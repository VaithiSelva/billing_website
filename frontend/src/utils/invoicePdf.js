import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import BillDetails from "../components/BillDetails/BillDetails";
import TodaySalesDocument from "../components/BillDetails/TodaySalesDocument";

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

const createDocumentPdfBlob = async (documentElement) => {
  const canvasModule = await import("html2canvas");
  const html2canvas = canvasModule.default;
  const host = document.createElement("div");
  host.id = `invoice-pdf-render-${Date.now()}`;
  Object.assign(host.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: "900px",
    opacity: "0",
    pointerEvents: "none",
    zIndex: "-1",
  });
  document.body.appendChild(host);
  let root;

  try {
    root = createRoot(host);
    flushSync(() => root.render(documentElement));
    const invoice = host.firstElementChild;
    if (!invoice) throw new Error("The invoice preview could not be rendered.");

    await Promise.all([...invoice.querySelectorAll("img")].map(async (image) => {
      if (!image.complete) {
        await new Promise((resolve, reject) => {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", () => reject(new Error("The invoice logo could not be loaded.")), { once: true });
        });
      }
      if (!image.naturalWidth) throw new Error("The invoice logo could not be loaded.");
    }));
    if (document.fonts?.ready) await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const canvas = await html2canvas(invoice, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      logging: false,
      windowWidth: 900,
      windowHeight: Math.max(window.innerHeight, invoice.scrollHeight),
      onclone: (clonedDocument) => {
        const clonedHost = clonedDocument.getElementById(host.id);
        if (clonedHost) {
          clonedHost.style.opacity = "1";
          clonedHost.style.zIndex = "auto";
        }
      },
    });

    const { jsPDF: PdfDocument } = await import("jspdf");
    const pdf = new PdfDocument({ format: "a4", unit: "mm", compress: true });
    const marginLeft = 12;
    const marginTop = 9;
    const contentWidth = 186;
    const contentHeight = 279;
    const pixelsPerMm = canvas.width / contentWidth;
    const naturalHeight = canvas.height / pixelsPerMm;
    const scale = Math.min(1, contentHeight / naturalHeight);
    const renderedWidth = contentWidth * scale;
    const renderedHeight = naturalHeight * scale;
    const left = marginLeft + (contentWidth - renderedWidth) / 2;
    pdf.addImage(
      canvas.toDataURL("image/png"),
      "PNG",
      left,
      marginTop,
      renderedWidth,
      renderedHeight,
    );

    return pdf.output("blob");
  } finally {
    root?.unmount();
    host.remove();
  }
};

export const createInvoicePdfBlob = async (bill, language = "en") => (
  createDocumentPdfBlob(createElement(BillDetails, { bill, language, pdfMode: true }))
);

export const downloadInvoicePdf = async (bill, language = "en") => {
  const blob = await createInvoicePdfBlob(bill, language);
  triggerDownload(blob, `${bill.id || "invoice"}.pdf`);
};

export const downloadTodaySalesPdf = async (report) => {
  const blob = await createDocumentPdfBlob(
    createElement(TodaySalesDocument, { report, pdfMode: true }),
  );
  triggerDownload(blob, `today-sales-${report.date}.pdf`);
};
