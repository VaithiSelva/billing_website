import { getUsage } from "../db/usage.js";

export const getTodaySales = async (env) => {
  const date = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
  const summary = await env.DB.prepare(`
    SELECT COUNT(*) AS total_invoices,
           COALESCE(SUM(current_bill_amount), 0) AS total_sales
    FROM invoices WHERE invoice_date = ?
  `).bind(date).first();
  const rows = await env.DB.prepare(`
    SELECT invoice_number, customer_name, invoice_date, current_bill_amount
    FROM invoices
    WHERE invoice_date = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 1000
  `).bind(date).all();
  return Response.json({
    date,
    totalInvoices: Number(summary?.total_invoices) || 0,
    totalSales: Number(summary?.total_sales) || 0,
    invoices: rows.results || [],
  });
};

export const getDailyLimit = async (env) => {
  const usage = await getUsage(env.DB);
  const tables = await env.DB.prepare(`
    SELECT name FROM sqlite_master
    WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
  `).all();
  return Response.json({
    source: "application",
    updatedAt: new Date().toISOString(),
    applicationUsage: usage,
    cloudflare: {
      workers: {
        totalRequests: null,
        dailyLimit: null,
        remaining: null,
        percentage: null,
      },
      d1: {
        rowsRead: null,
        rowsReadLimit: null,
        rowsReadPercentage: null,
        rowsWritten: null,
        rowsWrittenLimit: null,
        rowsWrittenPercentage: null,
        storageBytes: null,
        storagePercentage: null,
      },
    },
    availableTables: (tables.results || []).map((row) => row.name),
    note: "Actual Cloudflare usage requires authenticated Cloudflare Analytics/API access. This endpoint does not present application counters as Cloudflare limits.",
  });
};
