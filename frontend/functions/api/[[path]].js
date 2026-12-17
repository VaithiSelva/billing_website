const proxyRequest = async (request, env) => {
  if (!env.BILLING_API && !env.BILLING_API_ORIGIN) {
    return Response.json({ message: "Billing API origin is not configured." }, { status: 503 });
  }

  const incoming = new URL(request.url);
  incoming.pathname = incoming.pathname.replace(/^\/api(?=\/|$)/, "") || "/";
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

  const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(incoming.hostname);
  const isPrivateIpv4 = /^(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(incoming.hostname);
  if (isLoopback || isPrivateIpv4) {
    const localApi = new URL("http://127.0.0.1:8787");
    localApi.pathname = incoming.pathname;
    localApi.search = incoming.search;
    return fetch(new Request(localApi, init));
  }

  if (env.BILLING_API) {
    return env.BILLING_API.fetch(new Request(incoming, init));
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
  upstream.pathname = incoming.pathname;
  upstream.search = incoming.search;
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
