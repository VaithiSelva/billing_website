import {
  createInvoice,
  getInvoice,
  getInvoiceSummary,
  listInvoices,
  removeAllInvoices,
  removeInvoice,
  updateInvoice,
  reconcileSummaries,
} from "../db/invoices.js";

const jsonError = (message, status = 400) => Response.json({ message }, { status });
const MAX_AMOUNT = 1_000_000_000;

class ValidationError extends Error {}

const amount = (value, label) => {
  const parsed = Number(value ?? 0);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_AMOUNT) {
    throw new ValidationError(`${label} must be a non-negative amount.`);
  }
  return parsed;
};

const truncateUtf8 = (value, maxBytes) => {
  const encoder = new TextEncoder();
  let result = "";
  let byteLength = 0;
  for (const character of value) {
    const characterLength = encoder.encode(character).length;
    if (byteLength + characterLength > maxBytes) break;
    result += character;
    byteLength += characterLength;
  }
  return result;
};

const parseBill = (source, { allowHistoricalProducts = false } = {}) => {
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    throw new ValidationError("Invoice details are required.");
  }
  const customerName = typeof source.customerName === "string" ? source.customerName.trim() : "";
  const customerAddress = typeof source.customerAddress === "string" ? source.customerAddress.trim() : "";
  const customerPhone = typeof source.customerPhone === "string" ? source.customerPhone.trim() : "";
  const date = source.date;
  if (!customerName || customerName.length > 200) throw new ValidationError("Enter a valid customer name.");
  if (customerAddress.length > 1000) throw new ValidationError("Customer address is too long.");
  if (!customerPhone || customerPhone.length > 50) throw new ValidationError("Enter a valid customer phone number.");
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) !== date) {
    throw new ValidationError("Enter a valid invoice date.");
  }
  if (!Array.isArray(source.products) || source.products.length < 1 || source.products.length > 100) {
    throw new ValidationError("An invoice must contain between 1 and 100 products.");
  }
  const products = source.products.map((item) => {
    const rawProductId = item?.productId;
    let productId = null;
    if (rawProductId != null && rawProductId !== "") {
      productId = typeof rawProductId === "number" || typeof rawProductId === "string"
        ? Number(rawProductId)
        : Number.NaN;
    }
    const productName = typeof item?.productName === "string" ? item.productName.trim() : "";
    const historicalProduct = allowHistoricalProducts && productId === null
      && productName.length > 0 && productName.length <= 200;
    const weight = Number(item?.weight ?? 1);
    const bags = Number(item?.bags ?? item?.quantity ?? 1);
    const price = amount(item?.price ?? item?.rate, "Product price");
    if (!historicalProduct && (!Number.isSafeInteger(productId) || productId <= 0)) {
      throw new ValidationError("Select an active product from the product list.");
    }
    if (!Number.isFinite(weight) || weight <= 0 || weight > MAX_AMOUNT) {
      throw new ValidationError("Product weight must be greater than zero.");
    }
    if (!Number.isFinite(bags) || bags <= 0 || bags > MAX_AMOUNT) {
      throw new ValidationError("Product quantity must be greater than zero.");
    }
    const lineAmount = weight * price;
    if (!Number.isFinite(lineAmount) || lineAmount > MAX_AMOUNT) {
      throw new ValidationError("Product amount exceeds the supported limit.");
    }
    return {
      productId,
      ...(historicalProduct ? { productName } : {}),
      weight,
      bags,
      price,
      amount: lineAmount,
    };
  });
  const subtotal = products.reduce((sum, product) => sum + product.amount, 0);
  if (subtotal > MAX_AMOUNT) throw new ValidationError("Invoice subtotal exceeds the supported limit.");
  const previousPending = amount(source.previousPending, "Previous pending");
  const transportCharge = amount(source.transportCharge, "Transport charge");
  const tax = amount(source.tax, "Tax");
  const discount = amount(source.discount, "Discount");
  if (discount > subtotal + previousPending + transportCharge + tax) {
    throw new ValidationError("Discount cannot exceed the invoice total.");
  }
  const currentBillAmount = subtotal + tax - discount;
  const totalPayable = currentBillAmount + previousPending + transportCharge;
  if (!Number.isFinite(totalPayable) || totalPayable > MAX_AMOUNT) {
    throw new ValidationError("Invoice total exceeds the supported limit.");
  }
  return {
    customerName,
    customerAddress,
    customerPhone,
    date,
    products,
    previousPending,
    transportCharge,
    tax,
    discount,
    subtotal,
    currentBillAmount,
    totalPayable,
  };
};

const readQuery = (url) => {
  const page = Number(url.searchParams.get("page") || 1);
  const limit = Number(url.searchParams.get("limit") || 15);
  const date = url.searchParams.get("date") || "";
  const search = truncateUtf8((url.searchParams.get("search") || "").trim(), 48);
  const searchType = url.searchParams.get("searchType") || "customer";
  const cursor = url.searchParams.get("cursor") || "";
  const customerId = url.searchParams.get("customerId") || "";
  if (!["customer", "invoice", "date"].includes(searchType)) {
    throw new ValidationError("Select a valid search type.");
  }
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ValidationError("Page must be positive and limit must be between 1 and 100.");
  }
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date)
    || new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) !== date)) {
    throw new ValidationError("Enter a valid invoice date filter.");
  }
  return { page, limit, date, search, searchType, cursor, customerId };
};

const bodyJson = async (request) => {
  try {
    return await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
};

const isInvalidProductSelection = (error) => (
  error instanceof Error && (
    error.message.startsWith("Unknown product ID:")
    || error.message === "Historical product does not belong to this invoice."
  )
);

export const getInvoices = async (request, env, url) => {
  let query;
  try {
    query = readQuery(url);
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    return jsonError(error.message);
  }
  return Response.json(await listInvoices(env.DB, query));
};

export const getDashboardSummary = async (env) => Response.json({
  summary: await getInvoiceSummary(env.DB),
});

export const createInvoiceRequest = async (request, env) => {
  try {
    const bill = parseBill(await bodyJson(request));
    const savedBill = await createInvoice(env.DB, bill);
    return Response.json({ bill: savedBill }, { status: 201 });
  } catch (error) {
    if (error instanceof ValidationError) return jsonError(error.message);
    if (isInvalidProductSelection(error)) return jsonError(error.message);
    throw error;
  }
};

export const getInvoiceRequest = async (env, invoiceNumber) => {
  const bill = await getInvoice(env.DB, invoiceNumber);
  return bill ? Response.json({ bill }) : jsonError("Invoice not found.", 404);
};

export const updateInvoiceRequest = async (request, env, invoiceNumber) => {
  try {
    const bill = parseBill(await bodyJson(request), { allowHistoricalProducts: true });
    const savedBill = await updateInvoice(env.DB, invoiceNumber, bill);
    return savedBill ? Response.json({ bill: savedBill }) : jsonError("Invoice not found.", 404);
  } catch (error) {
    if (error instanceof ValidationError) return jsonError(error.message);
    if (isInvalidProductSelection(error)) return jsonError(error.message);
    throw error;
  }
};

export const deleteInvoiceRequest = async (env, invoiceNumber) => (
  await removeInvoice(env.DB, invoiceNumber)
    ? new Response(null, { status: 204 })
    : jsonError("Invoice not found.", 404)
);

export const deleteAllInvoicesRequest = async (env) => {
  await removeAllInvoices(env.DB);
  return Response.json({ success: true });
};

export const reconcileSummaryRequest = async (env) => (
  Response.json({ reconciled: await reconcileSummaries(env.DB) })
);
