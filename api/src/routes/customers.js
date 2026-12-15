import {
  editCustomer,
  getCustomer,
  getCustomerDashboard,
  getCustomers,
  removeCustomer,
  saveCustomer,
} from "../controllers/customers.js";

export const handleCustomerRoute = async (request, env, url) => {
  const method = request.method.toUpperCase();
  if (url.pathname === "/products" && method === "GET") {
    const result = await env.DB.prepare(
      "SELECT id, name, sort_order FROM products WHERE is_active = 1 ORDER BY sort_order",
    ).all();
    return Response.json({ products: result.results || [] });
  }
  if (url.pathname === "/customers" && method === "GET") return getCustomers(request, env, url);
  if (url.pathname === "/customers" && method === "POST") return saveCustomer(request, env);
  const summaryMatch = url.pathname.match(/^\/customers\/([^/]+)\/summary$/);
  if (summaryMatch && method === "GET") return getCustomerDashboard(env, summaryMatch[1]);
  const match = url.pathname.match(/^\/customers\/([^/]+)$/);
  if (match && method === "GET") return getCustomer(env, match[1]);
  if (match && method === "PUT") return editCustomer(request, env, match[1]);
  if (match && method === "DELETE") return removeCustomer(env, match[1]);
  return null;
};
