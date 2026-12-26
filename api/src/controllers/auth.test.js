import assert from "node:assert/strict";
import test from "node:test";
import {
  changePassword,
  adminAccountRecovery,
  generateAdminRecoveryCodes,
  verifyLoginOtp,
} from "./auth.js";
import {
  encryptTotpSecret,
  hashPassword,
  randomHex,
  sha256Hex,
} from "../services/authCrypto.js";

const request = (path, body) => new Request(`https://example.test${path}`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "CF-Connecting-IP": "192.0.2.1",
    "User-Agent": "test-agent",
  },
  body: JSON.stringify(body),
});

const authenticatedRequest = (path, body, token) => new Request(`https://example.test${path}`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Cookie: `ledgerly_session=${token}`,
  },
  body: JSON.stringify(body),
});

const totpCode = async (secret, time) => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let buffer = 0;
  const bytes = [];
  for (const character of secret) {
    buffer = (buffer << 5) | alphabet.indexOf(character);
    bits += 5;
    if (bits >= 8) {
      bytes.push((buffer >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(bytes),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const counter = Math.floor(time / 30000);
  const message = new Uint8Array(8);
  let value = counter;
  for (let index = 7; index >= 0; index -= 1) {
    message[index] = value & 255;
    value = Math.floor(value / 256);
  }
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, message));
  const offset = digest[digest.length - 1] & 15;
  const binary = ((digest[offset] & 127) << 24)
    | ((digest[offset + 1] & 255) << 16)
    | ((digest[offset + 2] & 255) << 8)
    | (digest[offset + 3] & 255);
  return String(binary % 1000000).padStart(6, "0");
};

const mockUser = async (overrides = {}) => ({
  id: "admin-1",
  name: "Admin",
  email: "admin@example.com",
  role: "Administrator",
  is_active: 1,
  two_factor_enabled: 1,
  totp_secret: "encrypted-old-totp",
  totp_last_counter: -1,
  failed_attempts: 0,
  locked_until: 0,
  password_hash: await hashPassword("SecurePassword123!"),
  ...overrides,
});

test("changing a password keeps the current session and invalidates other sessions", async () => {
  const user = await mockUser();
  const sessionToken = "a".repeat(64);
  let statements;
  const env = {
    DB: {
      prepare: (query) => ({
        bind: (...values) => ({
          query,
          values,
          first: async () => user,
          run: async () => ({ meta: { changes: 1 } }),
        }),
      }),
      batch: async (prepared) => {
        statements = prepared;
        return prepared.map(() => ({ meta: { changes: 1 } }));
      },
    },
  };
  const response = await changePassword(
    authenticatedRequest("/auth/change-password", {
      currentPassword: "SecurePassword123!",
      newPassword: "AnotherSecure456!",
    }, sessionToken),
    env,
    { id: user.id, email: user.email },
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.match(result.message, /Other active sessions were signed out/);
  assert.equal(statements.length, 3);
  assert.match(statements[1].query, /token_hash <> \?/);
  assert.equal(statements[1].values[1].length, 64);
  assert.match(statements[2].query, /password_changed/);
});

test("password change rejects an incorrect current password", async () => {
  const user = await mockUser();
  let batchCalled = false;
  const env = {
    DB: {
      prepare: (query) => ({
        bind: () => ({
          first: async () => user,
          run: async () => ({ meta: { changes: 1 }, query }),
        }),
      }),
      batch: async () => {
        batchCalled = true;
        return [];
      },
    },
  };
  const response = await changePassword(
    authenticatedRequest("/auth/change-password", {
      currentPassword: "WrongPassword123!",
      newPassword: "AnotherSecure456!",
    }, "b".repeat(64)),
    env,
    { id: user.id, email: user.email },
  );
  const result = await response.json();

  assert.equal(response.status, 400);
  assert.equal(result.message, "Current password is incorrect.");
  assert.equal(batchCalled, false);
});

test("admin recovery requires an administrator session", async () => {
  const response = await generateAdminRecoveryCodes(
    request("/auth/recovery-codes", {}),
    { DB: {} },
    { role: "User" },
  );
  assert.equal(response.status, 403);
});

test("admin account recovery consumes one code and starts a new TOTP setup", async () => {
  const recoveryCode = "01234567-89ABCDEF-01234567-89ABCDEF";
  const user = await mockUser();
  let statements;
  const env = {
    TOTP_ENCRYPTION_KEY: "stable-test-key",
    DB: {
      prepare: (query) => ({
        bind: (...values) => ({
          query,
          values,
          first: async () => user,
          run: async () => ({ meta: { changes: 1 } }),
        }),
      }),
      batch: async (prepared) => {
        statements = prepared;
        return prepared.map(() => ({ meta: { changes: 1 } }));
      },
    },
  };
  const response = await adminAccountRecovery(
    request("/login/admin-recovery", {
      email: user.email,
      password: "SecurePassword123!",
      recoveryCode,
    }),
    env,
  );
  const result = await response.json();
  const codeHash = await sha256Hex(recoveryCode.replace(/[-\s]/g, "").toLowerCase());

  assert.equal(response.status, 200);
  assert.equal(result.setupRequired, true);
  assert.equal(result.recoveryCompleted, true);
  assert.ok(result.otpauthUrl.startsWith("otpauth://totp/"));
  assert.match(statements[0].query, /totp_secret = NULL, totp_pending_secret = \?/);
  assert.match(statements[0].query, /admin_recovery_codes/);
  assert.ok(statements[0].values.includes(codeHash));
  assert.match(statements[2].query, /INSERT INTO auth_challenges/);
  assert.match(statements[3].query, /DELETE FROM sessions/);
  assert.match(statements[5].query, /DELETE FROM admin_recovery_codes/);
  assert.ok(!JSON.stringify(statements.map((statement) => statement.values)).includes(recoveryCode));
});

test("recovery code generation requires reauthentication and returns only newly generated codes", async () => {
  const env = { TOTP_ENCRYPTION_KEY: "stable-test-key" };
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  const user = await mockUser({
    totp_secret: await encryptTotpSecret(env, secret),
    totp_last_counter: Math.floor(Date.now() / 30000) - 2,
  });
  let statements;
  env.DB = {
    prepare: (query) => ({
      bind: (...values) => ({
        query,
        values,
        first: async () => user,
        run: async () => ({ meta: { changes: 1 } }),
      }),
    }),
    batch: async (prepared) => {
      statements = prepared;
      return prepared.map(() => ({ meta: { changes: 1 } }));
    },
  };
  const response = await generateAdminRecoveryCodes(
    request("/auth/recovery-codes", {
      password: "SecurePassword123!",
      otp: await totpCode(secret, Date.now()),
    }),
    env,
    { id: user.id, role: "Administrator" },
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.recoveryCodes.length, 10);
  assert.ok(result.recoveryCodes.every((code) => /^[A-F0-9]{8}(-[A-F0-9]{8}){3}$/.test(code)));
  assert.match(statements[0].query, /DELETE FROM admin_recovery_codes/);
  for (const code of result.recoveryCodes) {
    const codeHash = await sha256Hex(code.replace(/-/g, "").toLowerCase());
    assert.ok(statements.some((statement) => statement.values.includes(codeHash)));
  }
  assert.ok(!JSON.stringify(statements.map((statement) => statement.values))
    .includes(result.recoveryCodes[0]));
});

test("first admin authenticator enrollment returns a one-time recovery code set", async () => {
  const env = { TOTP_ENCRYPTION_KEY: "stable-test-key" };
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  const challengeToken = randomHex(32);
  const user = await mockUser({
    totp_secret: null,
    totp_pending_secret: await encryptTotpSecret(env, secret),
    totp_pending_expires_at: Math.floor(Date.now() / 1000) + 600,
    totp_last_counter: Math.floor(Date.now() / 30000) - 2,
  });
  const challenge = {
    user_id: user.id,
    email: user.email,
    challenge_hash: await sha256Hex(challengeToken),
    used: 0,
    attempts: 0,
    expires_at: Math.floor(Date.now() / 1000) + 300,
  };
  let statements;
  env.DB = {
    prepare: (query) => ({
      bind: (...values) => ({
        query,
        values,
        first: async () => (query.includes("FROM auth_challenges") ? challenge : user),
        run: async () => ({ meta: { changes: 1 } }),
      }),
    }),
    batch: async (prepared) => {
      statements = prepared;
      return prepared.map(() => ({ meta: { changes: 1 } }));
    },
  };
  const response = await verifyLoginOtp(
    request("/login/verify-otp", {
      email: user.email,
      otp: await totpCode(secret, Date.now()),
      challenge: "challenge-1",
      token: challengeToken,
    }),
    env,
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.user.twoFactorEnabled, true);
  assert.equal(result.recoveryCodes.length, 10);
  assert.match(statements[0].query, /DELETE FROM admin_recovery_codes/);
  assert.ok(response.headers.get("Set-Cookie"));
});
