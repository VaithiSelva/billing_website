import {
  createInvoiceRequest,
  deleteAllInvoicesRequest,
  deleteInvoiceRequest,
  getInvoiceRequest,
  getDashboardSummary,
  getInvoices,
  updateInvoiceRequest,
  reconcileSummaryRequest,
} from "../controllers/invoices.js";

export const handleInvoiceRoute = async (request, env, url) => {
  const { pathname } = url;
  const method = request.method.toUpperCase();
  if (pathname === "/dashboard/summary" && method === "GET") return getDashboardSummary(env);
  if (pathname === "/dashboard/reconcile" && method === "POST") return reconcileSummaryRequest(env);
  if (pathname === "/bills" && method === "GET") return getInvoices(request, env, url);
  if (pathname === "/bills/export" && method === "GET") return getInvoices(request, env, url);
  if (pathname === "/bills" && method === "POST") return createInvoiceRequest(request, env);
  if (pathname === "/bills" && method === "DELETE") return deleteAllInvoicesRequest(env);
  const match = pathname.match(/^\/bills\/([^/]+)$/);
  if (!match) return null;
  let invoiceNumber;
  try {
    invoiceNumber = decodeURIComponent(match[1]);
  } catch {
    return Response.json({ message: "Invalid invoice number." }, { status: 400 });
  }
  if (method === "GET") return getInvoiceRequest(env, invoiceNumber);
  if (method === "PUT") return updateInvoiceRequest(request, env, invoiceNumber);
  if (method === "DELETE") return deleteInvoiceRequest(env, invoiceNumber);
  return null;
};
