import { getUsage } from "../db/usage.js";
import { getCloudflareDailyUsage } from "../services/cloudflareAnalytics.js";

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
  let cloudflareUsage;
  try {
    cloudflareUsage = await getCloudflareDailyUsage(env);
  } catch (error) {
    console.error("Cloudflare analytics request failed.", error);
    return Response.json({
      message: error instanceof Error ? error.message : "Cloudflare analytics request failed.",
      applicationUsage: usage,
    }, { status: 502 });
  }

  const percentage = (used, limit) => Math.min(100, (used / limit) * 100);
  return Response.json({
    source: "cloudflare-analytics",
    updatedAt: new Date().toISOString(),
    date: cloudflareUsage.date,
    applicationUsage: usage,
    cloudflare: {
      workers: {
        totalRequests: cloudflareUsage.workers.totalRequests,
        dailyLimit: cloudflareUsage.workers.dailyLimit,
        percentage: percentage(cloudflareUsage.workers.totalRequests, cloudflareUsage.workers.dailyLimit),
      },
      d1: {
        rowsRead: cloudflareUsage.d1.rowsRead,
        rowsReadLimit: cloudflareUsage.d1.rowsReadLimit,
        rowsReadPercentage: percentage(cloudflareUsage.d1.rowsRead, cloudflareUsage.d1.rowsReadLimit),
        rowsWritten: cloudflareUsage.d1.rowsWritten,
        rowsWrittenLimit: cloudflareUsage.d1.rowsWrittenLimit,
        rowsWrittenPercentage: percentage(cloudflareUsage.d1.rowsWritten, cloudflareUsage.d1.rowsWrittenLimit),
        storageBytes: cloudflareUsage.d1.storageBytes,
        storageLimitBytes: cloudflareUsage.d1.storageLimitBytes,
        storagePercentage: percentage(cloudflareUsage.d1.storageBytes, cloudflareUsage.d1.storageLimitBytes),
      },
    },
    availableTables: (tables.results || []).map((row) => row.name),
    note: "Cloudflare Analytics values use UTC and can be delayed; they are for monitoring, not a billing record. D1 storage is the current account total.",
  });
};
