import assert from "node:assert/strict";
import test from "node:test";
import { resetUserTotp } from "./users.js";

const request = () => new Request("https://example.test/users/user-1/totp/reset", {
  method: "POST",
  headers: { "CF-Connecting-IP": "192.0.2.1", "User-Agent": "test-agent" },
});

test("TOTP reset is restricted to administrators", async () => {
  const response = await resetUserTotp(request(), { DB: {} }, { role: "User" }, "user-1");
  assert.equal(response.status, 403);
});

test("resets TOTP, lockout, challenges, and sessions for an enabled user", async () => {
  let statements;
  const env = {
    DB: {
      prepare: (query) => ({
        bind: (...values) => ({
          query,
          values,
          first: async () => ({
            id: "user-1",
            email: "staff@example.com",
            two_factor_enabled: 1,
          }),
        }),
      }),
      batch: async (queries) => {
        statements = queries;
        return [{ meta: { changes: 1 } }, { meta: { changes: 2 } }, { meta: { changes: 1 } }, {}];
      },
    },
  };
  const response = await resetUserTotp(
    request(),
    env,
    { role: "Administrator", email: "admin@example.com" },
    "user-1",
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    message: "Authenticator reset. The user must sign in and scan a new QR code.",
  });
  assert.match(statements[0].query, /totp_secret = NULL, totp_pending_secret = NULL/);
  assert.match(statements[0].query, /failed_attempts = 0, locked_until = 0/);
  assert.deepEqual(statements[0].values, ["user-1"]);
  assert.match(statements[1].query, /UPDATE auth_challenges SET used = 1/);
  assert.deepEqual(statements[1].values, ["user-1"]);
  assert.match(statements[2].query, /DELETE FROM sessions WHERE email = \?/);
  assert.deepEqual(statements[2].values, ["staff@example.com"]);
  assert.match(statements[3].query, /INSERT INTO auth_audit_log/);
  assert.deepEqual(statements[3].values, [
    "staff@example.com",
    "totp_reset_by:admin@example.com",
    "192.0.2.1",
    "test-agent",
  ]);
});

test("does not reset TOTP when authenticator sign-in is disabled", async () => {
  const env = {
    DB: {
      prepare: () => ({
        bind: () => ({
          first: async () => ({
            id: "user-1",
            email: "staff@example.com",
            two_factor_enabled: 0,
          }),
        }),
      }),
      batch: async () => {
        throw new Error("A disabled authenticator must not be reset.");
      },
    },
  };
  const response = await resetUserTotp(
    request(),
    env,
    { role: "Administrator", email: "admin@example.com" },
    "user-1",
  );
  assert.equal(response.status, 409);
});
