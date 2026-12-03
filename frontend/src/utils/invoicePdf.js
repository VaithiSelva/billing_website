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

const drawPageHeader = (pdf, bill, pageNumber, logoDataUrl) => {
  pdf.setTextColor(0, 0, 0);
  pdf.setDrawColor(0, 0, 0);
  pdf.setLineWidth(0.3);
  pdf.rect(12, 9, 186, 279);

  pdf.addImage(logoDataUrl, "PNG", 16, 14, 26, 26);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.text(invoiceShop.name, 46, 18);
  pdf.setFontSize(12);
  pdf.text(invoiceShop.businessName, 46, 24);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.text(invoiceShop.tagline, 46, 29);
  pdf.text(invoiceShop.address, 46, 34);
  pdf.text(`Mobile: ${invoiceShop.mobile}`, 46, 39);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text("INVOICE", 194, 19, { align: "right" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.text(`No. ${bill.id || "-"}`, 194, 26, { align: "right" });
  pdf.text(formatDate(bill.date), 194, 32, { align: "right" });
  if (pageNumber > 1) pdf.text(`Page ${pageNumber}`, 194, 38, { align: "right" });

  pdf.setLineWidth(0.7);
  pdf.line(16, 44, 194, 44);
  pdf.setLineWidth(0.25);

  pdf.setFillColor(248, 248, 248);
  pdf.rect(16, 49, 178, 31, "FD");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8.5);
  pdf.text("BILL TO", 21, 57);
  pdf.text("INVOICE DETAILS", 119, 57);
  pdf.setFont("helvetica", "normal");
  pdf.text(bill.customerName || "-", 21, 64);
  const customerAddressLines = pdf.splitTextToSize(bill.customerAddress || "-", 88);
  pdf.text(customerAddressLines, 21, 69);
  pdf.text(`Phone: ${bill.customerPhone || "-"}`, 21, 77);

  pdf.setFont("helvetica", "bold");
  pdf.text("Invoice No.", 119, 64);
  pdf.setFont("helvetica", "normal");
  pdf.text(bill.id || "-", 145, 64);
  pdf.setFont("helvetica", "bold");
  pdf.text("Date", 119, 71);
  pdf.setFont("helvetica", "normal");
  pdf.text(formatDate(bill.date), 145, 71);
  pdf.setFont("helvetica", "bold");
  pdf.text("Customer", 119, 78);
  pdf.setFont("helvetica", "normal");
  pdf.text(bill.customerName || "-", 145, 78);

  pdf.setFont("helvetica", "bold");
  pdf.text("Address", 16, 87);
  pdf.setFont("helvetica", "normal");
  const addressLines = pdf.splitTextToSize(bill.customerAddress || "-", 178);
  pdf.text(addressLines, 16, 92);
  const headerBottom = 92 + addressLines.length * 4 + 3;
  pdf.line(16, headerBottom, 194, headerBottom);
  return headerBottom + 5;
};

const drawTableHeader = (pdf, y) => {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8.5);
  pdf.text("PRODUCT DETAILS", page.margin, y);
  y += 7;
  pdf.setFillColor(238, 238, 238);
  pdf.rect(page.margin, y, page.width - page.margin * 2, 9, "F");
  pdf.setDrawColor(0, 0, 0);
  pdf.rect(page.margin, y, page.width - page.margin * 2, 9);

  for (const column of columns) {
    const textX = column.align === "right" ? column.x + column.width - 2 : column.x + 2;
    pdf.text(column.title.toUpperCase(), textX, y + 6, { align: column.align });
    if (column !== columns[0]) {
      pdf.line(column.x, y, column.x, y + 9);
    }
  }
  return y + 11;
};

const startContinuationPage = (pdf, bill, logoDataUrl) => {
  pdf.addPage();
  const headerBottom = drawPageHeader(pdf, bill, pdf.getNumberOfPages(), logoDataUrl);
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

const addInvoiceContent = (pdf, bill, logoDataUrl) => {
  const headerBottom = drawPageHeader(pdf, bill, 1, logoDataUrl);
  let y = drawTableHeader(pdf, headerBottom);

  for (const product of bill.products || []) {
    const details = getInvoiceProductDetails(product);
    const productLines = pdf.splitTextToSize(product.productName || "-", columns[0].width - 4);
    const rowHeight = Math.max(8, productLines.length * 4 + 3);
    if (y + rowHeight + 48 > page.bottom) {
      y = startContinuationPage(pdf, bill, logoDataUrl);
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
    pdf.rect(page.margin, y, page.width - page.margin * 2, rowHeight);
    pdf.line(columns[1].x, y, columns[1].x, y + rowHeight);
    pdf.line(columns[2].x, y, columns[2].x, y + rowHeight);
    pdf.line(columns[3].x, y, columns[3].x, y + rowHeight);
    pdf.line(columns[4].x, y, columns[4].x, y + rowHeight);
    y += rowHeight;
    pdf.line(page.margin, y, page.width - page.margin, y);
  }

  const totals = getInvoiceTotals(bill);
  if (y + 43 > page.bottom) {
    y = startContinuationPage(pdf, bill, logoDataUrl);
  }

  y += 10;
  const summaryX = 125;
  const summaryWidth = 69;
  pdf.setDrawColor(0, 0, 0);
  pdf.rect(summaryX, y, summaryWidth, 35);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.text("Product Total", summaryX + 4, y + 7);
  pdf.text(formatCurrency(totals.current), summaryX + summaryWidth - 4, y + 7, { align: "right" });
  pdf.line(summaryX, y + 10, summaryX + summaryWidth, y + 10);
  pdf.text("Previous Pending", summaryX + 4, y + 16);
  pdf.text(formatCurrency(totals.previous), summaryX + summaryWidth - 4, y + 16, { align: "right" });
  pdf.line(summaryX, y + 19, summaryX + summaryWidth, y + 19);
  pdf.text("Transport Charge", summaryX + 4, y + 25);
  pdf.text(formatCurrency(totals.transport), summaryX + summaryWidth - 4, y + 25, { align: "right" });
  pdf.setFillColor(224, 224, 224);
  pdf.rect(summaryX, y + 28, summaryWidth, 7, "FD");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text("GRAND TOTAL", summaryX + 4, y + 33);
  pdf.text(formatCurrency(totals.payable), summaryX + summaryWidth - 4, y + 33, { align: "right" });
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
  const logoResponse = await fetch(`${import.meta.env.BASE_URL}skr-vegetables-black-logo.png`);
  if (!logoResponse.ok) {
    throw new Error("The SKR Vegetables invoice logo could not be loaded.");
  }
  const logoBlob = await logoResponse.blob();
  const logo = new FileReader();
  const logoDataUrl = await new Promise((resolve, reject) => {
    logo.onload = () => resolve(logo.result);
    logo.onerror = () => reject(new Error("The SKR Vegetables invoice logo could not be read."));
    logo.readAsDataURL(logoBlob);
  });
  const pdf = new jsPDF({
    format: "a4",
    unit: "mm",
    compress: true,
    putOnlyUsedFonts: true,
  });
  addInvoiceContent(pdf, bill, logoDataUrl);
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
