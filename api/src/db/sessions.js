const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

const bytesToHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

export const hashSessionToken = async (token) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return bytesToHex(new Uint8Array(digest));
};

export const createSession = async (db, email) => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = bytesToHex(bytes);
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const tokenHash = await hashSessionToken(token);
  await db.prepare(
    "INSERT INTO sessions (token_hash, email, expires_at) VALUES (?, ?, ?)",
  ).bind(tokenHash, email, expiresAt).run();
  await db.prepare("DELETE FROM sessions WHERE expires_at <= ?")
    .bind(Math.floor(Date.now() / 1000)).run();

  return { token, expiresAt };
};

export const findSession = async (db, token) => {
  const tokenHash = await hashSessionToken(token);
  return db.prepare(
    "SELECT email, expires_at FROM sessions WHERE token_hash = ? AND expires_at > ?",
  ).bind(tokenHash, Math.floor(Date.now() / 1000)).first();
};

export const deleteSession = async (db, token) => {
  const tokenHash = await hashSessionToken(token);
  await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
};

export { SESSION_TTL_SECONDS };
