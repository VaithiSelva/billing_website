import { findSession } from "../db/sessions.js";

export const readSessionToken = (request) => {
  const cookie = request.headers.get("Cookie") || "";
  const sessionCookie = cookie.split(";").map((part) => part.trim())
    .find((part) => part.startsWith("ledgerly_session=") || part.startsWith("__Host-ledgerly_session="));
  if (!sessionCookie) return "";
  try {
    const token = decodeURIComponent(sessionCookie.slice(sessionCookie.indexOf("=") + 1));
    return /^[0-9a-f]{64}$/.test(token) ? token : "";
  } catch {
    return "";
  }
};

export const requireAuth = async (request, env) => {
  const token = readSessionToken(request);
  if (!token) return null;
  return findSession(env.DB, token);
};
