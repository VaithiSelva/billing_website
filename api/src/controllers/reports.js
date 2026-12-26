import { getUsage } from "../db/usage.js";
import { getCloudflareDailyUsage } from "../services/cloudflareAnalytics.js";

const getSalesSnapshot = async (db, date) => {
  const [summary, productRows] = await Promise.all([
    db.prepare(`
      SELECT COUNT(*) AS total_invoices,
             COALESCE(SUM(current_bill_amount), 0) AS total_sales
      FROM invoices WHERE invoice_date = ?
    `).bind(date).first(),
    db.prepare(`
      SELECT items.product_name,
             COALESCE(SUM(items.weight * COALESCE(items.bags, items.quantity, 1)), 0) AS total_weight,
             COALESCE(SUM(items.amount), 0) AS total_amount
      FROM invoice_items AS items
      JOIN invoices ON invoices.id = items.invoice_id
      WHERE invoices.invoice_date = ?
      GROUP BY items.product_id, items.product_name
      ORDER BY items.product_name COLLATE NOCASE
    `).bind(date).all(),
  ]);
  const products = (productRows.results || []).map((row) => ({
    productName: row.product_name,
    totalWeight: Number(row.total_weight) || 0,
    totalAmount: Number(row.total_amount) || 0,
  }));
  return {
    date,
    totalInvoices: Number(summary?.total_invoices) || 0,
    totalSales: Number(summary?.total_sales) || 0,
    totalWeight: products.reduce((sum, product) => sum + product.totalWeight, 0),
    products,
  };
};

export const getTodaySales = async (env, url) => {
  const currentDate = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
  const date = url.searchParams.get("date") || currentDate;
  const page = Number(url.searchParams.get("page") || 1);
  const limit = Number(url.searchParams.get("limit") || 15);
  if (date !== currentDate && (
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) !== date
  )) {
    return Response.json({ message: "Enter a valid report date." }, { status: 400 });
  }
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return Response.json({ message: "Page must be positive and limit must be between 1 and 100." }, { status: 400 });
  }
  const yesterdayDate = new Date(Date.parse(`${date}T00:00:00.000Z`) - 86400000)
    .toISOString().slice(0, 10);
  const [today, yesterday, rows] = await Promise.all([
    getSalesSnapshot(env.DB, date),
    getSalesSnapshot(env.DB, yesterdayDate),
    env.DB.prepare(`
    SELECT invoice_number, customer_name, invoice_date, current_bill_amount
    FROM invoices
    WHERE invoice_date = ?
    ORDER BY created_at DESC, id DESC
    LIMIT ? OFFSET ?
    `).bind(date, limit, (page - 1) * limit).all(),
  ]);
  const totalInvoices = today.totalInvoices;
  return Response.json({
    date,
    totalInvoices,
    totalSales: today.totalSales,
    today,
    yesterday,
    invoices: rows.results || [],
    pagination: { page, limit, total: totalInvoices, pages: Math.ceil(totalInvoices / limit) },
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
    note: "Cloudflare Analytics values use UTC and can be delayed; they are for monitoring, not a billing record. Storage shows only the configured billing database against its 500 MiB per-database limit; the 5 GiB storage allowance is shared by all D1 databases in the account.",
  });
};
