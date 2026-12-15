const proxyRequest = async (request, env) => {
  if (!env.BILLING_API_ORIGIN) {
    return Response.json({ message: "Billing API origin is not configured." }, { status: 503 });
  }

  let upstream;
  try {
    upstream = new URL(env.BILLING_API_ORIGIN);
  } catch {
    return Response.json({ message: "Billing API origin is invalid." }, { status: 500 });
  }
  if (upstream.protocol !== "https:" && upstream.hostname !== "localhost" && upstream.hostname !== "127.0.0.1") {
    return Response.json({ message: "Billing API origin must use HTTPS." }, { status: 500 });
  }

  const incoming = new URL(request.url);
  upstream.pathname = incoming.pathname.replace(/^\/api(?=\/|$)/, "") || "/";
  upstream.search = incoming.search;
  const headers = new Headers(request.headers);
  headers.delete("Host");
  const init = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }
  return fetch(new Request(upstream, init));
};

export const onRequest = ({ request, env }) => proxyRequest(request, env);

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return proxyRequest(request, env);
    }
    if (!env.ASSETS) {
      return Response.json({ message: "Static assets binding is not configured." }, { status: 503 });
    }
    return env.ASSETS.fetch(request);
  },
};
