import { formatCurrency, formatDate } from "./format";
import { getInvoiceProductDetails, getInvoiceTotals, invoiceShop } from "./invoiceData";

const page = { width: 210, height: 297, margin: 16, bottom: 246 };
const columns = [
  { title: "Product", x: 16, width: 59, align: "left" },
  { title: "Rate", x: 75, width: 33, align: "right" },
  { title: "Weight", x: 108, width: 28, align: "right" },
  { title: "Bag", x: 136, width: 17, align: "right" },
  { title: "Amount", x: 153, width: 41, align: "right" },
];

const drawPageHeader = (pdf, bill, pageNumber) => {
  pdf.setTextColor(0, 0, 0);
  pdf.setDrawColor(0, 0, 0);
  pdf.setLineWidth(0.25);
  pdf.rect(12, 9, 186, 279);

  pdf.rect(16, 14, 15, 16);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(5.5);
  pdf.text("LOGO", 23.5, 23, { align: "center" });

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.text(invoiceShop.name.toUpperCase(), 36, 19);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.text(invoiceShop.address, 36, 25);
  pdf.text(`Mobile: ${invoiceShop.mobile}`, 36, 31);

  pdf.line(16, 38, 194, 38);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text("INVOICE", page.width / 2, 48, { align: "center" });

  pdf.setFontSize(8.5);
  pdf.text("Customer Name", 16, 59);
  pdf.setFont("helvetica", "normal");
  pdf.text(bill.customerName || "-", 16, 64);
  pdf.setFont("helvetica", "bold");
  pdf.text("Date", 16, 73);
  pdf.setFont("helvetica", "normal");
  pdf.text(formatDate(bill.date), 16, 78);

  pdf.setFont("helvetica", "bold");
  pdf.text("Invoice No", 105, 59);
  pdf.setFont("helvetica", "normal");
  pdf.text(bill.id || "-", 105, 64);
  pdf.setFont("helvetica", "bold");
  pdf.text("Mobile Number", 105, 73);
  pdf.setFont("helvetica", "normal");
  pdf.text(bill.customerPhone || "-", 105, 78);
  pdf.setFont("helvetica", "bold");
  pdf.text("Address", 16, 87);
  pdf.setFont("helvetica", "normal");
  const addressLines = pdf.splitTextToSize(bill.customerAddress || "-", 178);
  pdf.text(addressLines, 16, 92);
  if (pageNumber > 1) {
    pdf.setFontSize(7.5);
    pdf.text(`Page ${pageNumber}`, 194, 87, { align: "right" });
  }
  const headerBottom = 92 + addressLines.length * 4 + 3;
  pdf.line(16, headerBottom, 194, headerBottom);
  return headerBottom + 5;
};

const drawTableHeader = (pdf, y) => {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8.5);
  pdf.text("PRODUCT DETAILS", page.margin, y);
  y += 7;
  pdf.setFont("helvetica", "normal");
  pdf.line(page.margin, y + 2, page.width - page.margin, y + 2);

  for (const column of columns) {
    const textX = column.align === "right" ? column.x + column.width - 2 : column.x + 2;
    pdf.text(column.title, textX, y, { align: column.align });
  }
  y += 4;
  pdf.line(page.margin, y, page.width - page.margin, y);
  return y + 2;
};

const startContinuationPage = (pdf, bill) => {
  pdf.addPage();
  const headerBottom = drawPageHeader(pdf, bill, pdf.getNumberOfPages());
  return drawTableHeader(pdf, headerBottom);
};

const drawSignatureFooter = (pdf) => {
  pdf.line(16, 266, 194, 266);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.text("Customer Signature", 16, 274);
  pdf.text("Authorized Signature", 194, 274, { align: "right" });
  pdf.text("Thank You For Your Business!", page.width / 2, 283, { align: "center" });
};

const addInvoiceContent = (pdf, bill) => {
  const headerBottom = drawPageHeader(pdf, bill, 1);
  let y = drawTableHeader(pdf, headerBottom);

  for (const product of bill.products || []) {
    const details = getInvoiceProductDetails(product);
    const productLines = pdf.splitTextToSize(product.productName || "-", columns[0].width - 4);
    const rowHeight = Math.max(8, productLines.length * 4 + 3);
    if (y + rowHeight + 48 > page.bottom) {
      y = startContinuationPage(pdf, bill);
    }

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.text(productLines, columns[0].x + 2, y + 5);
    const values = [
      formatCurrency(details.rate),
      `${details.weight} kg`,
      String(details.bags),
      formatCurrency(details.amount),
    ];
    for (let index = 1; index < columns.length; index += 1) {
      const column = columns[index];
      pdf.text(values[index - 1], column.x + column.width - 2, y + 5, { align: "right" });
    }
    y += rowHeight;
    pdf.line(page.margin, y, page.width - page.margin, y);
  }

  const totals = getInvoiceTotals(bill);
  if (y + 43 > page.bottom) {
    y = startContinuationPage(pdf, bill);
  }

  y += 8;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text("Product Total", page.margin, y);
  pdf.setFont("helvetica", "normal");
  pdf.text(formatCurrency(totals.current), page.margin, y + 5);
  y += 13;

  pdf.setFont("helvetica", "bold");
  pdf.text("Previous Pending", page.margin, y);
  pdf.setFont("helvetica", "normal");
  pdf.text(formatCurrency(totals.previous), page.margin, y + 5);
  y += 13;

  pdf.setFont("helvetica", "bold");
  pdf.text("Transport Charge", page.margin, y);
  pdf.setFont("helvetica", "normal");
  pdf.text(formatCurrency(totals.transport), page.margin, y + 5);
  y += 12;

  pdf.line(page.margin, y, page.width - page.margin, y);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);
  pdf.text("GRAND TOTAL", page.margin, y + 8);
  pdf.text(formatCurrency(totals.payable), page.width - page.margin, y + 8, { align: "right" });
  pdf.line(page.margin, y + 14, page.width - page.margin, y + 14);
  drawSignatureFooter(pdf);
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

export const createInvoicePdfBlob = async (bill) => {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({
    format: "a4",
    unit: "mm",
    compress: true,
    putOnlyUsedFonts: true,
  });
  addInvoiceContent(pdf, bill);
  return pdf.output("blob");
};

export const downloadInvoicePdf = async (bill) => {
  const blob = await createInvoicePdfBlob(bill);
  triggerDownload(blob, `${bill.id || "invoice"}.pdf`);
};

export const downloadBillsZip = async (bills, filename = "all-bills.zip") => {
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
  triggerDownload(archive, filename);
};
