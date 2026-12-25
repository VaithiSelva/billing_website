import { deleteSessionsForEmail } from "../db/sessions.js";
import { hashPassword, randomHex } from "../services/authCrypto.js";

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const isAdmin = (session) => session?.role === "Administrator";

export const listUsers = async (env, session, url) => {
  if (!isAdmin(session)) return Response.json({ message: "Administrator access required." }, { status: 403 });
  const search = String(url.searchParams.get("search") || "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get("limit") || "15", 10) || 15));
  const where = search ? "WHERE name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\'" : "";
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const count = await env.DB.prepare(`SELECT COUNT(*) AS total FROM users ${where}`)
    .bind(...(search ? [pattern, pattern] : [])).first();
  const result = await env.DB.prepare(`
    SELECT id, name, email, role, two_factor_enabled, is_active,
      CASE WHEN password_hash IS NULL THEN 0 ELSE 1 END AS password_set,
      failed_attempts, locked_until, invited_at, password_updated_at, created_at, updated_at
    FROM users ${where}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).bind(...(search ? [pattern, pattern, limit, (page - 1) * limit] : [limit, (page - 1) * limit])).all();
  return Response.json({
    users: result.results || [],
    pagination: { page, limit, total: count.total, pages: Math.ceil(count.total / limit) },
  });
};

export const createUser = async (request, env, session) => {
  if (!isAdmin(session)) return Response.json({ message: "Administrator access required." }, { status: 403 });
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ message: "Request body must be a JSON object." }, { status: 400 });
  }
  const name = String(body.name || "").trim();
  const email = normalizeEmail(body.email);
  if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ message: "Name and a valid email are required." }, { status: 400 });
  }
  const role = body.role === "Administrator" ? "Administrator" : "User";
  const twoFactorEnabled = body.twoFactorEnabled ? 1 : 0;
  const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (existing) return Response.json({ message: "A user with this email already exists." }, { status: 409 });
  let passwordHash;
  try {
    passwordHash = await hashPassword(String(body.password || ""));
  } catch (error) {
    return Response.json({ message: error.message }, { status: 400 });
  }

  const id = randomHex(16);
  await env.DB.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, two_factor_enabled, is_active)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `).bind(id, name, email, passwordHash, role, twoFactorEnabled).run();
  const user = await env.DB.prepare(`
    SELECT id, name, email, role, two_factor_enabled, is_active,
      failed_attempts, locked_until, invited_at, password_updated_at, created_at, updated_at
    FROM users WHERE id = ?
  `).bind(id).first();
  return Response.json({ user }, { status: 201 });
};

export const updateUser = async (request, env, session, userId) => {
  if (!isAdmin(session)) return Response.json({ message: "Administrator access required." }, { status: 403 });
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ message: "Request body must be a JSON object." }, { status: 400 });
  }
  const existing = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(userId).first();
  if (!existing) return Response.json({ message: "User not found." }, { status: 404 });
  const name = body.name == null ? existing.name : String(body.name).trim();
  const role = body.role == null ? existing.role : (body.role === "Administrator" ? "Administrator" : "User");
  const twoFactorEnabled = body.twoFactorEnabled == null ? existing.two_factor_enabled : (body.twoFactorEnabled ? 1 : 0);
  const isActive = body.isActive == null ? existing.is_active : (body.isActive ? 1 : 0);
  if (!name || name.length > 100) return Response.json({ message: "Name is required." }, { status: 400 });
  let passwordHash;
  if (typeof body.password === "string" && body.password) {
    try {
      passwordHash = await hashPassword(body.password);
    } catch (error) {
      return Response.json({ message: error.message }, { status: 400 });
    }
  }

  await env.DB.prepare(`
    UPDATE users SET name = ?, role = ?, two_factor_enabled = ?, is_active = ?,
      password_hash = COALESCE(?, password_hash),
      password_updated_at = CASE WHEN ? IS NULL THEN password_updated_at ELSE CURRENT_TIMESTAMP END,
      failed_attempts = CASE WHEN ? IS NULL THEN failed_attempts ELSE 0 END,
      locked_until = CASE WHEN ? IS NULL THEN locked_until ELSE 0 END,
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).bind(
    name,
    role,
    twoFactorEnabled,
    isActive,
    passwordHash || null,
    passwordHash || null,
    passwordHash || null,
    passwordHash || null,
    userId,
  ).run();
  if (!twoFactorEnabled || role !== "Administrator") {
    await env.DB.prepare("DELETE FROM admin_recovery_codes WHERE user_id = ?")
      .bind(userId).run();
  }
  if (!isActive) await deleteSessionsForEmail(env.DB, existing.email);
  if (passwordHash) {
    await deleteSessionsForEmail(env.DB, existing.email);
    await env.DB.prepare("UPDATE auth_challenges SET used = 1 WHERE user_id = ? AND used = 0")
      .bind(userId).run();
  }
  const user = await env.DB.prepare(`
    SELECT id, name, email, role, two_factor_enabled, is_active,
      failed_attempts, locked_until, invited_at, password_updated_at, created_at, updated_at
    FROM users WHERE id = ?
  `).bind(userId).first();
  return Response.json({ user });
};

export const deleteUser = async (env, session, userId) => {
  if (!isAdmin(session)) return Response.json({ message: "Administrator access required." }, { status: 403 });
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(userId).first();
  if (!user) return Response.json({ message: "User not found." }, { status: 404 });
  if (user.role === "Administrator") {
    const count = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'Administrator'",
    ).first();
    if (count.count <= 1) return Response.json({ message: "At least one administrator is required." }, { status: 400 });
  }
  await deleteSessionsForEmail(env.DB, user.email);
  await env.DB.prepare("DELETE FROM auth_challenges WHERE user_id = ?").bind(userId).run();
  await env.DB.prepare("DELETE FROM admin_recovery_codes WHERE user_id = ?").bind(userId).run();
  await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(userId).run();
  return new Response(null, { status: 204 });
};

export const unlockUser = async (env, session, userId) => {
  if (!isAdmin(session)) return Response.json({ message: "Administrator access required." }, { status: 403 });
  const result = await env.DB.prepare(`
    UPDATE users SET failed_attempts = 0, locked_until = 0, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(userId).run();
  if (!result.success) return Response.json({ message: "User not found." }, { status: 404 });
  return Response.json({ message: "User unlocked successfully." });
};

export const resetUserTotp = async (request, env, session, userId) => {
  if (!isAdmin(session)) return Response.json({ message: "Administrator access required." }, { status: 403 });
  const user = await env.DB.prepare(
    "SELECT id, email, two_factor_enabled FROM users WHERE id = ?",
  ).bind(userId).first();
  if (!user) return Response.json({ message: "User not found." }, { status: 404 });
  if (!user.two_factor_enabled) {
    return Response.json({ message: "Authenticator sign-in is not enabled for this user." }, { status: 409 });
  }

  const result = await env.DB.batch([
    env.DB.prepare(`
      UPDATE users SET totp_secret = NULL, totp_pending_secret = NULL,
        totp_pending_expires_at = 0, totp_last_counter = 0,
        failed_attempts = 0, locked_until = 0, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(userId),
    env.DB.prepare("UPDATE auth_challenges SET used = 1 WHERE user_id = ? AND used = 0")
      .bind(userId),
    env.DB.prepare("DELETE FROM sessions WHERE email = ?").bind(user.email),
    env.DB.prepare(`
      INSERT INTO auth_audit_log (email, action, success, ip, user_agent)
      VALUES (?, ?, 1, ?, ?)
    `).bind(
      normalizeEmail(user.email),
      `totp_reset_by:${normalizeEmail(session.email)}`,
      request.headers.get("CF-Connecting-IP") || "",
      request.headers.get("User-Agent") || "",
    ),
    env.DB.prepare("DELETE FROM admin_recovery_codes WHERE user_id = ?")
      .bind(userId),
  ]);
  if (!result[0]?.meta?.changes) {
    return Response.json({ message: "User could not be reset. Reload and try again." }, { status: 409 });
  }
  return Response.json({
    message: "Authenticator reset. The user must sign in and scan a new QR code.",
  });
};
