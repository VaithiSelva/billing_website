import {
  createSession,
  deleteSession,
  deleteSessionsForEmail,
  hashSessionToken,
  SESSION_TTL_SECONDS,
} from "../db/sessions.js";
import { readSessionToken } from "../middleware/auth.js";
import {
  createTotpUri,
  decryptTotpSecret,
  encryptTotpSecret,
  generateTotpSecret,
  hashPassword,
  randomHex,
  sha256Hex,
  verifyPassword,
  verifyTotp,
} from "../services/authCrypto.js";

const cookieName = (request) => new URL(request.url).protocol === "https:"
  ? "__Host-ledgerly_session"
  : "ledgerly_session";

const nowSeconds = () => Math.floor(Date.now() / 1000);
const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const audit = async (db, { email, action, success, request }) => {
  await db.prepare(
    "INSERT INTO auth_audit_log (email, action, success, ip, user_agent) VALUES (?, ?, ?, ?, ?)",
  ).bind(
    normalizeEmail(email),
    action,
    success ? 1 : 0,
    request.headers.get("CF-Connecting-IP") || "",
    request.headers.get("User-Agent") || "",
  ).run();
};

const ensureLegacyAdmin = async (db, env) => {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD_HASH) return null;
  const email = normalizeEmail(env.ADMIN_EMAIL);
  const existing = await db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
  if (existing) return existing;
  await db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, two_factor_enabled)
    VALUES (?, 'Administrator', ?, ?, 'Administrator', 1)
  `).bind(randomHex(16), email, env.ADMIN_PASSWORD_HASH).run();
  return db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
};

const issueLoginChallenge = async (db, user, email) => {
  const id = randomHex(16);
  const token = randomHex(32);
  await db.prepare(
    "UPDATE auth_challenges SET used = 1 WHERE email = ? AND challenge_type = 'login_2fa' AND used = 0",
  ).bind(email).run();
  await db.prepare(`
    INSERT INTO auth_challenges
      (id, user_id, email, challenge_type, challenge_hash, expires_at)
    VALUES (?, ?, ?, 'login_2fa', ?, ?)
  `).bind(id, user.id, email, await sha256Hex(token), nowSeconds() + 300).run();
  return { challenge: id, token };
};

const jsonBody = async (request) => {
  try {
    return await request.json();
  } catch {
    return null;
  }
};

const passwordCookie = (request, token, maxAge) =>
  `${cookieName(request)}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

const constantTimeEqual = (actual, supplied) => {
  if (typeof actual !== "string" || typeof supplied !== "string") return false;
  let difference = actual.length ^ supplied.length;
  for (let index = 0; index < Math.min(actual.length, supplied.length); index += 1) {
    difference |= actual.charCodeAt(index) ^ supplied.charCodeAt(index);
  }
  return difference === 0;
};

const recordTotpFailure = async (db, user, email, request, challengeId) => {
  if (challengeId) {
    await db.prepare(`
      UPDATE auth_challenges SET attempts = attempts + 1,
        used = CASE WHEN attempts + 1 >= 5 THEN 1 ELSE used END
      WHERE id = ? AND used = 0
    `).bind(challengeId).run();
  }
  const attempts = user.failed_attempts + 1;
  const lock = attempts >= 5 ? nowSeconds() + 15 * 60 : 0;
  await db.prepare(`
    UPDATE users SET failed_attempts = ?, locked_until = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(attempts >= 5 ? 0 : attempts, lock, user.id).run();
  await audit(db, { email, action: "totp_verification", success: false, request });
  return lock;
};

const recordSecurityFailure = async (db, user, email, request, action) => {
  const attempts = user.failed_attempts + 1;
  const lock = attempts >= 5 ? nowSeconds() + 15 * 60 : 0;
  await db.prepare(`
    UPDATE users SET failed_attempts = ?, locked_until = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(attempts >= 5 ? 0 : attempts, lock, user.id).run();
  await audit(db, { email, action, success: false, request });
  return lock;
};

const normalizeRecoveryCode = (value) => String(value || "").replace(/[\s-]/g, "").toLowerCase();

const storeAdminRecoveryCodes = async (db, user, request) => {
  const codes = Array.from({ length: 10 }, () => {
    const value = randomHex(16).toUpperCase();
    return `${value.slice(0, 8)}-${value.slice(8, 16)}-${value.slice(16, 24)}-${value.slice(24)}`;
  });
  const statements = [
    db.prepare("DELETE FROM admin_recovery_codes WHERE user_id = ?").bind(user.id),
  ];
  for (const code of codes) {
    statements.push(db.prepare(`
      INSERT INTO admin_recovery_codes (id, user_id, code_hash)
      VALUES (?, ?, ?)
    `).bind(randomHex(16), user.id, await sha256Hex(normalizeRecoveryCode(code))));
  }
  statements.push(db.prepare(`
    INSERT INTO auth_audit_log (email, action, success, ip, user_agent)
    VALUES (?, 'recovery_codes_generated', 1, ?, ?)
  `).bind(
    normalizeEmail(user.email),
    request.headers.get("CF-Connecting-IP") || "",
    request.headers.get("User-Agent") || "",
  ));
  await db.batch(statements);
  return codes;
};

const lockedResponse = (lockedUntil) => Response.json({
  message: "Account locked. Try again later.",
  lockedUntil,
}, { status: 423 });

export const login = async (request, env) => {
  const credentials = await jsonBody(request);
  if (!credentials || typeof credentials.email !== "string" || typeof credentials.password !== "string") {
    return Response.json({ message: "Request body must be valid JSON." }, { status: 400 });
  }
  await ensureLegacyAdmin(env.DB, env);
  const email = normalizeEmail(credentials.email);
  const user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();

  if (!user) {
    await audit(env.DB, { email, action: "login", success: false, request });
    return Response.json({ message: "The email or password is incorrect." }, { status: 401 });
  }
  if (!user.is_active) {
    await audit(env.DB, { email, action: "login", success: false, request });
    return Response.json({ message: "This account is disabled." }, { status: 403 });
  }
  if (user.locked_until > nowSeconds()) {
    await audit(env.DB, { email, action: "login_locked", success: false, request });
    return lockedResponse(user.locked_until);
  }
  const valid = await verifyPassword(credentials.password, user.password_hash);
  if (!valid) {
    const attempts = user.failed_attempts + 1;
    const lock = attempts >= 5 ? nowSeconds() + 15 * 60 : 0;
    await env.DB.prepare(`
      UPDATE users SET failed_attempts = ?, locked_until = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(attempts >= 5 ? 0 : attempts, lock, user.id).run();
    await audit(env.DB, { email, action: "login", success: false, request });
    return lock
      ? Response.json({ message: "Account locked for 15 minutes.", lockedUntil: lock }, { status: 423 })
      : Response.json({ message: "The email or password is incorrect." }, { status: 401 });
  }

  if (user.two_factor_enabled && !env.TOTP_ENCRYPTION_KEY) {
    return Response.json({
      message: "TOTP is not configured on the API. Set TOTP_ENCRYPTION_KEY and restart the Worker.",
    }, { status: 503 });
  }
  await env.DB.prepare(`
    UPDATE users SET failed_attempts = 0, locked_until = 0, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(user.id).run();

  if (user.two_factor_enabled) {
    let secret = user.totp_secret ? null : user.totp_pending_secret;
    if (user.totp_secret) {
      secret = await decryptTotpSecret(env, user.totp_secret);
    } else if (!secret || user.totp_pending_expires_at <= nowSeconds()) {
      secret = generateTotpSecret();
      const encryptedSecret = await encryptTotpSecret(env, secret);
      await env.DB.prepare(`
        UPDATE users SET totp_pending_secret = ?, totp_pending_expires_at = ?
        WHERE id = ?
      `).bind(encryptedSecret, nowSeconds() + 15 * 60, user.id).run();
    } else {
      secret = await decryptTotpSecret(env, secret);
    }
    const challenge = await issueLoginChallenge(env.DB, user, email);
    const setupRequired = !user.totp_secret;
    await audit(env.DB, { email, action: "totp_challenge_created", success: true, request });
    return Response.json({
      twoFactorRequired: true,
      setupRequired,
      email,
      ...challenge,
      ...(setupRequired ? {
        secret,
        otpauthUrl: createTotpUri(secret, email),
      } : {}),
    });
  }

  await audit(env.DB, { email, action: "login", success: true, request });
  const session = await createSession(env.DB, email);
  return Response.json({
    user: { id: user.id, name: user.name, email, role: user.role, twoFactorEnabled: false },
  }, { headers: { "Set-Cookie": passwordCookie(request, session.token, SESSION_TTL_SECONDS) } });
};

export const adminAccountRecovery = async (request, env) => {
  const body = await jsonBody(request);
  if (!body || typeof body.email !== "string" || typeof body.password !== "string"
    || typeof body.recoveryCode !== "string" || body.email.length > 254
    || body.password.length > 1024 || body.recoveryCode.length > 64) {
    return Response.json({ message: "Enter your email, password, and recovery code." }, { status: 400 });
  }
  const email = normalizeEmail(body.email);
  const user = await env.DB.prepare(
    "SELECT * FROM users WHERE email = ?",
  ).bind(email).first();
  const invalidResponse = () => Response.json({
    message: "Email, password, or recovery code is incorrect.",
  }, { status: 400 });
  if (!user || user.role !== "Administrator" || !user.is_active || !user.two_factor_enabled
    || !user.totp_secret) {
    await audit(env.DB, { email, action: "admin_account_recovery", success: false, request });
    return invalidResponse();
  }
  if (user.locked_until > nowSeconds()) return lockedResponse(user.locked_until);
  if (!await verifyPassword(body.password, user.password_hash)) {
    const lock = await recordSecurityFailure(env.DB, user, email, request, "admin_account_recovery");
    return lock ? lockedResponse(lock) : invalidResponse();
  }
  const normalizedCode = normalizeRecoveryCode(body.recoveryCode);
  if (!/^[0-9a-f]{32}$/.test(normalizedCode)) {
    const lock = await recordSecurityFailure(env.DB, user, email, request, "admin_account_recovery");
    return lock ? lockedResponse(lock) : invalidResponse();
  }
  const codeHash = await sha256Hex(normalizedCode);
  if (!env.TOTP_ENCRYPTION_KEY) {
    return Response.json({
      message: "TOTP is not configured on the API. Set TOTP_ENCRYPTION_KEY and restart the Worker.",
    }, { status: 503 });
  }

  const secret = generateTotpSecret();
  const encryptedSecret = await encryptTotpSecret(env, secret);
  const challengeId = randomHex(16);
  const challengeToken = randomHex(32);
  const challengeHash = await sha256Hex(challengeToken);
  const currentTime = nowSeconds();
  const pendingExpiresAt = currentTime + 15 * 60;
  const challengeExpiresAt = currentTime + 300;
  const codeExists = `
    EXISTS (
      SELECT 1 FROM admin_recovery_codes
      WHERE user_id = ? AND code_hash = ?
    )
  `;
  const recoveryStateExists = `
    EXISTS (
      SELECT 1 FROM users
      WHERE id = ? AND role = 'Administrator' AND is_active = 1
        AND two_factor_enabled = 1 AND totp_secret IS NULL
        AND totp_pending_secret = ? AND totp_pending_expires_at = ?
        AND locked_until <= ?
    )
  `;
  const statements = [
    env.DB.prepare(`
      UPDATE users SET totp_secret = NULL, totp_pending_secret = ?,
        totp_pending_expires_at = ?, totp_last_counter = -1,
        failed_attempts = 0, locked_until = 0, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND role = 'Administrator' AND is_active = 1
        AND password_hash = ? AND two_factor_enabled = 1
        AND totp_secret IS NOT NULL AND locked_until <= ?
        AND ${codeExists}
    `).bind(
      encryptedSecret,
      pendingExpiresAt,
      user.id,
      user.password_hash,
      currentTime,
      user.id,
      codeHash,
    ),
    env.DB.prepare(`
      UPDATE auth_challenges SET used = 1
      WHERE user_id = ? AND used = 0
        AND ${recoveryStateExists}
        AND ${codeExists}
    `).bind(
      user.id,
      user.id,
      encryptedSecret,
      pendingExpiresAt,
      currentTime,
      user.id,
      codeHash,
    ),
    env.DB.prepare(`
      INSERT INTO auth_challenges
        (id, user_id, email, challenge_type, challenge_hash, expires_at)
      SELECT ?, id, email, 'login_2fa', ?, ?
      FROM users
      WHERE id = ? AND role = 'Administrator' AND is_active = 1
        AND two_factor_enabled = 1 AND totp_secret IS NULL
        AND totp_pending_secret = ? AND totp_pending_expires_at = ?
        AND locked_until <= ? AND ${codeExists}
    `).bind(
      challengeId,
      challengeHash,
      challengeExpiresAt,
      user.id,
      encryptedSecret,
      pendingExpiresAt,
      currentTime,
      user.id,
      codeHash,
    ),
    env.DB.prepare(`
      DELETE FROM sessions
      WHERE LOWER(email) = LOWER(?)
        AND ${recoveryStateExists}
        AND ${codeExists}
    `).bind(
      user.email,
      user.id,
      encryptedSecret,
      pendingExpiresAt,
      currentTime,
      user.id,
      codeHash,
    ),
    env.DB.prepare(`
      INSERT INTO auth_audit_log (email, action, success, ip, user_agent)
      SELECT ?, 'admin_account_recovery', 1, ?, ?
      WHERE ${recoveryStateExists}
        AND ${codeExists}
    `).bind(
      email,
      request.headers.get("CF-Connecting-IP") || "",
      request.headers.get("User-Agent") || "",
      user.id,
      encryptedSecret,
      pendingExpiresAt,
      currentTime,
      user.id,
      codeHash,
    ),
    env.DB.prepare(`
      DELETE FROM admin_recovery_codes
      WHERE user_id = ? AND code_hash = ?
        AND ${recoveryStateExists}
    `).bind(
      user.id,
      codeHash,
      user.id,
      encryptedSecret,
      pendingExpiresAt,
      currentTime,
    ),
  ];
  const result = await env.DB.batch(statements);
  if (!result[0]?.meta?.changes) {
    const lock = await recordSecurityFailure(env.DB, user, email, request, "admin_account_recovery");
    return lock ? lockedResponse(lock) : invalidResponse();
  }
  return Response.json({
    twoFactorRequired: true,
    setupRequired: true,
    recoveryCompleted: true,
    email,
    challenge: challengeId,
    token: challengeToken,
    secret,
    otpauthUrl: createTotpUri(secret, email),
  });
};

export const verifyLoginOtp = async (request, env) => {
  const body = await jsonBody(request);
  if (!body || typeof body.email !== "string" || typeof body.otp !== "string"
    || typeof body.challenge !== "string" || typeof body.token !== "string") {
    return Response.json({ message: "Invalid verification request." }, { status: 400 });
  }
  const email = normalizeEmail(body.email);
  const challenge = await env.DB.prepare(`
    SELECT * FROM auth_challenges
    WHERE id = ? AND email = ? AND challenge_type = 'login_2fa'
      AND used = 0 AND attempts < 5 AND expires_at > ?
  `).bind(body.challenge, email, nowSeconds()).first();
  if (!challenge || !constantTimeEqual(challenge.challenge_hash, await sha256Hex(body.token))) {
    return Response.json({ message: "The verification request is invalid or expired. Sign in again." }, { status: 400 });
  }
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(challenge.user_id).first();
  if (!user || !user.is_active) return Response.json({ message: "This account is not available." }, { status: 403 });
  if (user.locked_until > nowSeconds()) return lockedResponse(user.locked_until);
  if (!env.TOTP_ENCRYPTION_KEY) {
    return Response.json({
      message: "TOTP is not configured on the API. Set TOTP_ENCRYPTION_KEY and restart the Worker.",
    }, { status: 503 });
  }

  const isSetup = !user.totp_secret;
  const encryptedSecret = isSetup ? user.totp_pending_secret : user.totp_secret;
  if (!encryptedSecret || (isSetup && user.totp_pending_expires_at <= nowSeconds())) {
    return Response.json({ message: "TOTP setup expired. Sign in again to restart." }, { status: 400 });
  }
  const secret = await decryptTotpSecret(env, encryptedSecret);
  const counter = await verifyTotp(secret, body.otp, Date.now(), user.totp_last_counter);
  if (counter == null) {
    const lock = await recordTotpFailure(env.DB, user, email, request, challenge.id);
    return lock
      ? lockedResponse(lock)
      : Response.json({ message: "The authenticator code is invalid or expired." }, { status: 400 });
  }

  const consumed = await env.DB.prepare(
    "UPDATE auth_challenges SET used = 1 WHERE id = ? AND used = 0 AND attempts < 5",
  ).bind(challenge.id).run();
  if (consumed.meta?.changes === 0) {
    return Response.json({ message: "This verification request has already been used." }, { status: 400 });
  }
  const update = isSetup
    ? await env.DB.prepare(`
      UPDATE users SET totp_secret = totp_pending_secret, totp_pending_secret = NULL,
        totp_pending_expires_at = 0, totp_last_counter = ?, failed_attempts = 0,
        locked_until = 0, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND totp_secret IS NULL AND totp_pending_secret IS NOT NULL
        AND totp_pending_expires_at > ? AND totp_last_counter < ?
        AND is_active = 1 AND two_factor_enabled = 1
    `).bind(counter, user.id, nowSeconds(), counter).run()
    : await env.DB.prepare(`
      UPDATE users SET totp_last_counter = ?, failed_attempts = 0, locked_until = 0,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND totp_last_counter < ? AND is_active = 1
        AND two_factor_enabled = 1
    `).bind(counter, user.id, counter).run();
  if (update.meta?.changes === 0) {
    return Response.json({ message: "The authenticator code is invalid or has already been used." }, { status: 400 });
  }

  await audit(env.DB, { email, action: isSetup ? "totp_enabled" : "login", success: true, request });
  const recoveryCodes = isSetup && user.role === "Administrator"
    ? await storeAdminRecoveryCodes(env.DB, user, request)
    : null;
  const session = await createSession(env.DB, email);
  return Response.json({
    user: { id: user.id, name: user.name, email, role: user.role, twoFactorEnabled: true },
    ...(recoveryCodes ? { recoveryCodes } : {}),
  }, { headers: { "Set-Cookie": passwordCookie(request, session.token, SESSION_TTL_SECONDS) } });
};

export const generateAdminRecoveryCodes = async (request, env, session) => {
  if (session?.role !== "Administrator") {
    return Response.json({ message: "Administrator access required." }, { status: 403 });
  }
  const body = await jsonBody(request);
  if (!body || typeof body.password !== "string" || body.password.length > 1024
    || typeof body.otp !== "string" || body.otp.length !== 6) {
    return Response.json({ message: "Enter your password and authenticator code." }, { status: 400 });
  }
  const user = await env.DB.prepare(
    "SELECT * FROM users WHERE id = ?",
  ).bind(session.id).first();
  if (!user || user.role !== "Administrator" || !user.is_active || !user.two_factor_enabled
    || !user.totp_secret) {
    return Response.json({ message: "Authenticator sign-in is not enabled for this administrator." }, { status: 409 });
  }
  if (user.locked_until > nowSeconds()) return lockedResponse(user.locked_until);
  if (!await verifyPassword(body.password, user.password_hash)) {
    const lock = await recordSecurityFailure(
      env.DB,
      user,
      user.email,
      request,
      "recovery_code_generation",
    );
    return lock
      ? lockedResponse(lock)
      : Response.json({ message: "Password or authenticator code is incorrect." }, { status: 400 });
  }
  if (!env.TOTP_ENCRYPTION_KEY) {
    return Response.json({
      message: "TOTP is not configured on the API. Set TOTP_ENCRYPTION_KEY and restart the Worker.",
    }, { status: 503 });
  }
  const secret = await decryptTotpSecret(env, user.totp_secret);
  const counter = await verifyTotp(secret, body.otp, Date.now(), user.totp_last_counter);
  if (counter == null) {
    const lock = await recordSecurityFailure(
      env.DB,
      user,
      user.email,
      request,
      "recovery_code_generation",
    );
    return lock
      ? lockedResponse(lock)
      : Response.json({ message: "Password or authenticator code is incorrect." }, { status: 400 });
  }
  const consumed = await env.DB.prepare(`
    UPDATE users SET totp_last_counter = ?, failed_attempts = 0,
      locked_until = 0, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND role = 'Administrator' AND is_active = 1
      AND two_factor_enabled = 1 AND totp_last_counter < ?
  `).bind(counter, user.id, counter).run();
  if (!consumed.meta?.changes) {
    return Response.json({ message: "The authenticator code has already been used. Try the next code." }, { status: 400 });
  }
  const recoveryCodes = await storeAdminRecoveryCodes(env.DB, user, request);
  return Response.json({ recoveryCodes });
};

export const changePassword = async (request, env, session) => {
  const body = await jsonBody(request);
  if (!body || typeof body.currentPassword !== "string"
    || body.currentPassword.length > 1024
    || typeof body.newPassword !== "string"
    || body.newPassword.length < 12
    || body.newPassword.length > 1024) {
    return Response.json({ message: "Enter your current password and a new password of at least 12 characters." }, { status: 400 });
  }
  if (!session?.id || !session.email) {
    return Response.json({ message: "Authentication required." }, { status: 401 });
  }

  const user = await env.DB.prepare(
    "SELECT * FROM users WHERE id = ? AND LOWER(email) = LOWER(?) AND is_active = 1",
  ).bind(session.id, session.email).first();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });
  if (user.locked_until > nowSeconds()) return lockedResponse(user.locked_until);
  if (!await verifyPassword(body.currentPassword, user.password_hash)) {
    const lock = await recordSecurityFailure(
      env.DB,
      user,
      user.email,
      request,
      "password_change",
    );
    return lock
      ? lockedResponse(lock)
      : Response.json({ message: "Current password is incorrect." }, { status: 400 });
  }
  if (await verifyPassword(body.newPassword, user.password_hash)) {
    return Response.json({ message: "Choose a new password different from your current password." }, { status: 400 });
  }

  let newPasswordHash;
  try {
    newPasswordHash = await hashPassword(body.newPassword);
  } catch (error) {
    return Response.json({ message: error.message }, { status: 400 });
  }

  const sessionToken = readSessionToken(request);
  if (!sessionToken) return Response.json({ message: "Authentication required." }, { status: 401 });
  const sessionHash = await hashSessionToken(sessionToken);
  const result = await env.DB.batch([
    env.DB.prepare(`
      UPDATE users SET password_hash = ?, password_updated_at = CURRENT_TIMESTAMP,
        failed_attempts = 0, locked_until = 0, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND password_hash = ? AND is_active = 1
    `).bind(newPasswordHash, user.id, user.password_hash),
    env.DB.prepare(`
      DELETE FROM sessions
      WHERE LOWER(email) = LOWER(?) AND token_hash <> ?
        AND EXISTS (
          SELECT 1 FROM users WHERE id = ? AND password_hash = ? AND is_active = 1
        )
    `).bind(user.email, sessionHash, user.id, newPasswordHash),
    env.DB.prepare(`
      INSERT INTO auth_audit_log (email, action, success, ip, user_agent)
      SELECT ?, 'password_changed', 1, ?, ?
      FROM users WHERE id = ? AND password_hash = ? AND is_active = 1
    `).bind(
      normalizeEmail(user.email),
      request.headers.get("CF-Connecting-IP") || "",
      request.headers.get("User-Agent") || "",
      user.id,
      newPasswordHash,
    ),
  ]);
  if (!result[0]?.meta?.changes) {
    return Response.json({ message: "Your account changed during this request. Reload and try again." }, { status: 409 });
  }
  return Response.json({ message: "Password updated. Other active sessions were signed out." });
};

export const forgotPassword = async (request, env) => {
  const body = await jsonBody(request);
  if (!body || typeof body.email !== "string" || typeof body.otp !== "string"
    || typeof body.password !== "string") {
    return Response.json({ message: "Enter your email, authenticator code, and new password." }, { status: 400 });
  }
  const email = normalizeEmail(body.email);
  const user = await env.DB.prepare(
    "SELECT * FROM users WHERE email = ? AND is_active = 1",
  ).bind(email).first();
  if (!user) return Response.json({ message: "The account or authenticator code is incorrect." }, { status: 400 });
  if (user.locked_until > nowSeconds()) return lockedResponse(user.locked_until);
  if (!user.two_factor_enabled || !user.totp_secret) {
    return Response.json({
      message: "This account has not set up an authenticator. Ask an administrator to reset the password.",
    }, { status: 400 });
  }
  if (!env.TOTP_ENCRYPTION_KEY) {
    return Response.json({
      message: "TOTP is not configured on the API. Set TOTP_ENCRYPTION_KEY and restart the Worker.",
    }, { status: 503 });
  }

  const secret = await decryptTotpSecret(env, user.totp_secret);
  const counter = await verifyTotp(secret, body.otp, Date.now(), user.totp_last_counter);
  if (counter == null) {
    const lock = await recordTotpFailure(env.DB, user, email, request, null);
    await audit(env.DB, { email, action: "password_reset", success: false, request });
    return lock
      ? lockedResponse(lock)
      : Response.json({ message: "The account or authenticator code is incorrect." }, { status: 400 });
  }

  let passwordHash;
  try {
    passwordHash = await hashPassword(body.password);
  } catch (error) {
    return Response.json({ message: error.message }, { status: 400 });
  }
  const update = await env.DB.prepare(`
    UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = 0,
      totp_last_counter = ?, password_updated_at = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND totp_last_counter < ? AND is_active = 1
  `).bind(passwordHash, counter, user.id, counter).run();
  if (update.meta?.changes === 0) {
    return Response.json({ message: "The authenticator code is invalid or has already been used." }, { status: 400 });
  }
  await deleteSessionsForEmail(env.DB, email);
  await audit(env.DB, { email, action: "password_reset", success: true, request });
  return Response.json({ message: "Password updated successfully." });
};

export const logout = async (request, env) => {
  const token = readSessionToken(request);
  if (token) await deleteSession(env.DB, token);
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": `${cookieName(request)}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` },
  });
};
