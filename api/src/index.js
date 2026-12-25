import { requireAuth } from "./middleware/auth.js";
import { handleAuthenticatedAuthRoute, handleAuthRoute } from "./routes/auth.js";
import { handleUserRoute } from "./routes/users.js";
import { handleInvoiceRoute } from "./routes/invoices.js";
import { handleCustomerRoute } from "./routes/customers.js";
import { handleReportRoute } from "./routes/reports.js";
import { handleProductRoute } from "./routes/products.js";
import { recordUsage } from "./db/usage.js";

const json = (body, status) => Response.json(body, { status });

const allowedOrigins = (env) => {
  const configured = String(env.FRONTEND_ORIGIN || "")
    .split(/[\s,]+/)
    .map((origin) => origin.trim())
    .filter(Boolean);
  return new Set(configured);
};

const isOriginAllowed = (origin, env) => {
  if (!origin) return false;
  if (allowedOrigins(env).has(origin)) return true;
  try {
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    return url.hostname === "localhost"
      || url.hostname === "127.0.0.1"
      || url.hostname === "[::1]"
      || /^10(?:\.\d{1,3}){3}$/.test(url.hostname)
      || /^192\.168(?:\.\d{1,3}){2}$/.test(url.hostname)
      || /^172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}$/.test(url.hostname);
  } catch {
    return false;
  }
};

const addCorsHeaders = (response, origin) => {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Credentials", "true");
  headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept");
  headers.set("Vary", "Origin");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const originAllowed = origin && isOriginAllowed(origin, env);
    const withCors = (response) => originAllowed ? addCorsHeaders(response, origin) : response;
    if (origin && !originAllowed) return json({ message: "Origin is not allowed." }, 403);
    if (request.method === "OPTIONS") {
      if (!originAllowed) return json({ message: "CORS is not configured." }, 403);
      return withCors(new Response(null, { status: 204 }));
    }
    if (!env.DB) return withCors(json({ message: "Database binding is not configured." }, 503));
    try {
      const url = new URL(request.url);
      let response = await handleAuthRoute(request, env, url.pathname, request.method.toUpperCase());
      if (!response && url.pathname === "/auth/session" && request.method === "GET") {
        const session = await requireAuth(request, env);
        response = session
          ? json({
            user: {
              id: session.id,
              name: session.name,
              email: session.email,
              role: session.role,
              twoFactorEnabled: Boolean(session.two_factor_enabled),
            },
          }, 200)
          : json({ message: "Authentication required." }, 401);
      }
      if (!response) {
        const session = await requireAuth(request, env);
        if (!session) {
          response = json({ message: "Authentication required." }, 401);
        } else {
          response = await handleAuthenticatedAuthRoute(
            request,
            env,
            url.pathname,
            request.method.toUpperCase(),
            session,
          )
            || await handleUserRoute(request, env, url.pathname, request.method.toUpperCase(), session)
            || await handleProductRoute(request, env, url)
            || await handleCustomerRoute(request, env, url)
            || await handleReportRoute(request, env, url)
            || await handleInvoiceRoute(request, env, url)
            || json({ message: "Not found." }, 404);
        }
      }
      let usageEvent = "api_request";
      if (request.method === "POST" && url.pathname === "/bills") usageEvent = "invoice_create";
      else if (request.method === "PUT" && url.pathname.startsWith("/bills/")) usageEvent = "invoice_edit";
      else if (request.method === "DELETE" && url.pathname.startsWith("/bills/")) usageEvent = "invoice_delete";
      else if (request.method === "GET" && url.pathname === "/bills" && url.searchParams.has("search")) usageEvent = "search_request";
      else if (request.method === "GET" && url.pathname.startsWith("/bills/")) usageEvent = "view_request";
      try {
        await recordUsage(env.DB, usageEvent);
      } catch (usageError) {
        console.error("Usage tracking failed.", usageError);
      }
      return withCors(response);
    } catch (error) {
      console.error("API request failed.", error);
      const response = json({ message: "An internal server error occurred." }, 500);
      return withCors(response);
    }
  },
};
