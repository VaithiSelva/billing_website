import {
  createOrUpdateCustomer,
  deleteCustomer,
  findCustomerByPhone,
  getCustomerSummary,
  listCustomers,
  updateCustomer,
} from "../db/customers.js";

const jsonError = (message, status = 400) => Response.json({ message }, { status });

export const getCustomers = async (request, env, url) => {
  const page = Number(url.searchParams.get("page") || 1);
  const limit = Number(url.searchParams.get("limit") || 50);
  const search = String(url.searchParams.get("search") || "").trim().slice(0, 48);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return jsonError("Page must be positive and limit must be between 1 and 100.");
  }
  return Response.json(await listCustomers(env.DB, { page, limit, search }));
};

export const getCustomer = async (env, phone) => {
  const customer = await findCustomerByPhone(env.DB, decodeURIComponent(phone));
  return customer
    ? Response.json({ customer })
    : jsonError("Customer not found.", 404);
};

export const saveCustomer = async (request, env) => {
  let source;
  try {
    source = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.");
  }
  const name = typeof source?.name === "string" ? source.name.trim() : "";
  const phone = typeof source?.phone === "string" ? source.phone.trim() : "";
  const address = typeof source?.address === "string" ? source.address.trim() : "";
  if (!name || name.length > 200) return jsonError("Enter a valid customer name.");
  if (!phone || phone.length > 50) return jsonError("Enter a valid phone number.");
  if (address.length > 1000) return jsonError("Customer address is too long.");
  return Response.json({
    customer: await createOrUpdateCustomer(env.DB, { name, phone, address }),
  }, { status: 201 });
};

export const getCustomerDashboard = async (env, customerId) => {
  const result = await getCustomerSummary(env.DB, customerId);
  return result
    ? Response.json(result)
    : jsonError("Customer not found.", 404);
};

export const editCustomer = async (request, env, customerId) => {
  let source;
  try {
    source = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.");
  }
  const name = typeof source?.name === "string" ? source.name.trim() : "";
  const phone = typeof source?.phone === "string" ? source.phone.trim() : "";
  const address = typeof source?.address === "string" ? source.address.trim() : "";
  if (!name || name.length > 200) return jsonError("Enter a valid customer name.");
  if (!phone || phone.length > 50) return jsonError("Enter a valid phone number.");
  if (address.length > 1000) return jsonError("Customer address is too long.");
  try {
    const customer = await updateCustomer(env.DB, decodeURIComponent(customerId), { name, phone, address });
    return customer ? Response.json({ customer }) : jsonError("Customer not found.", 404);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to update customer.");
  }
};

export const removeCustomer = async (env, customerId) => {
  try {
    return await deleteCustomer(env.DB, decodeURIComponent(customerId))
      ? new Response(null, { status: 204 })
      : jsonError("Customer not found.", 404);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to delete customer.");
  }
};
