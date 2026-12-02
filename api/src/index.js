import { requireAuth } from "./middleware/auth.js";
import { handleAuthRoute } from "./routes/auth.js";
import { handleInvoiceRoute } from "./routes/invoices.js";

const json = (body, status) => Response.json(body, { status });

const addCorsHeaders = (response, origin) => {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Credentials", "true");
  headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Accept");
  headers.set("Vary", "Origin");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const allowedOrigin = env.FRONTEND_ORIGIN;
    if (origin && origin !== allowedOrigin) return json({ message: "Origin is not allowed." }, 403);
    if (request.method === "OPTIONS") {
      if (!origin || !allowedOrigin) return json({ message: "CORS is not configured." }, 403);
      return addCorsHeaders(new Response(null, { status: 204 }), origin);
    }
    if (!env.DB) return json({ message: "Database binding is not configured." }, 503);
    try {
      const url = new URL(request.url);
      let response = await handleAuthRoute(request, env, url.pathname, request.method.toUpperCase());
      if (!response && url.pathname === "/auth/session" && request.method === "GET") {
        const session = await requireAuth(request, env);
        response = session
          ? json({ user: { name: "Administrator", email: session.email, role: "Administrator" } }, 200)
          : json({ message: "Authentication required." }, 401);
      }
      if (!response) {
        const session = await requireAuth(request, env);
        if (!session) {
          response = json({ message: "Authentication required." }, 401);
        } else {
          response = await handleInvoiceRoute(request, env, url)
            || json({ message: "Not found." }, 404);
        }
      }
      return origin && allowedOrigin ? addCorsHeaders(response, origin) : response;
    } catch (error) {
      console.error("API request failed.", error);
      const response = json({ message: "An internal server error occurred." }, 500);
      return origin && allowedOrigin ? addCorsHeaders(response, origin) : response;
    }
  },
};
