import { createSession, deleteSession, SESSION_TTL_SECONDS } from "../db/sessions.js";
import { readSessionToken } from "../middleware/auth.js";

const verifyPassword = async (password, encodedHash) => {
  const [algorithm, iterationsText, saltText, expectedText] = encodedHash.split("$");
  const iterations = Number(iterationsText);
  if (algorithm !== "pbkdf2-sha256" || !Number.isInteger(iterations)
    || iterations < 100000 || iterations > 1000000
    || !saltText || !expectedText) return false;
  let salt;
  let expected;
  try {
    salt = Uint8Array.from(atob(saltText), (character) => character.charCodeAt(0));
    expected = Uint8Array.from(atob(expectedText), (character) => character.charCodeAt(0));
  } catch {
    return false;
  }
  if (salt.length < 16 || expected.length !== 32) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const derived = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    hash: "SHA-256",
    salt,
    iterations,
  }, key, expected.length * 8);
  const actual = new Uint8Array(derived);
  let difference = actual.length ^ expected.length;
  for (let index = 0; index < Math.min(actual.length, expected.length); index += 1) {
    difference |= actual[index] ^ expected[index];
  }
  return difference === 0;
};

const cookieName = (request) => new URL(request.url).protocol === "https:"
  ? "__Host-ledgerly_session"
  : "ledgerly_session";

export const login = async (request, env) => {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD_HASH) {
    return Response.json({ message: "Admin authentication is not configured." }, { status: 503 });
  }
  let credentials;
  try {
    credentials = await request.json();
  } catch {
    return Response.json({ message: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!credentials || typeof credentials !== "object" || Array.isArray(credentials)
    || typeof credentials.email !== "string" || credentials.email.length > 254
    || typeof credentials.password !== "string" || credentials.password.length > 1024
    || credentials.email.trim().toLowerCase() !== env.ADMIN_EMAIL.trim().toLowerCase()
    || !await verifyPassword(credentials.password, env.ADMIN_PASSWORD_HASH)) {
    return Response.json({ message: "The email or password is incorrect." }, { status: 401 });
  }

  const session = await createSession(env.DB, env.ADMIN_EMAIL.trim().toLowerCase());
  const sameSite = env.COOKIE_SAME_SITE === "None" ? "None" : "Lax";
  return Response.json(
    { user: { name: "Administrator", email: env.ADMIN_EMAIL.trim().toLowerCase(), role: "Administrator" } },
    {
      headers: {
        "Set-Cookie": `${cookieName(request)}=${session.token}; Path=/; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=${SESSION_TTL_SECONDS}`,
      },
    },
  );
};

export const logout = async (request, env) => {
  const token = readSessionToken(request);
  if (token) await deleteSession(env.DB, token);
  const sameSite = env.COOKIE_SAME_SITE === "None" ? "None" : "Lax";
  return new Response(null, {
    status: 204,
    headers: {
      "Set-Cookie": `${cookieName(request)}=; Path=/; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=0`,
    },
  });
};
