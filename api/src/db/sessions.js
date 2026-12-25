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
    `SELECT sessions.email, sessions.expires_at,
      COALESCE(users.id, '') AS id,
      COALESCE(users.name, 'Administrator') AS name,
      COALESCE(users.role, 'Administrator') AS role,
      COALESCE(users.two_factor_enabled, 0) AS two_factor_enabled
     FROM sessions
     LEFT JOIN users ON LOWER(users.email) = LOWER(sessions.email)
     WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
  ).bind(tokenHash, Math.floor(Date.now() / 1000)).first();
};

export const deleteSession = async (db, token) => {
  const tokenHash = await hashSessionToken(token);
  await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
};

export const deleteSessionsForEmail = async (db, email) => {
  await db.prepare("DELETE FROM sessions WHERE email = ?").bind(email.toLowerCase()).run();
};

export { SESSION_TTL_SECONDS };
