import test from "node:test";
import assert from "node:assert/strict";
import {
  createTotpUri,
  decryptTotpSecret,
  encryptTotpSecret,
  hashPassword,
  verifyPassword,
  verifyTotp,
} from "./authCrypto.js";

test("password hashes use the Worker-supported PBKDF2 iteration count", async () => {
  const hash = await hashPassword("SecurePassword123!");

  assert.equal(hash.split("$")[1], "100000");
  assert.equal(await verifyPassword("SecurePassword123!", hash), true);
  assert.equal(await verifyPassword("DifferentPassword123!", hash), false);
});

test("verifies RFC 6238 TOTP codes and rejects reused counters", async () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

  assert.equal(await verifyTotp(secret, "287082", 59000), 1);
  assert.equal(await verifyTotp(secret, "287082", 59000, 1), null);
  assert.equal(await verifyTotp(secret, "not-code", 59000), null);
});

test("encrypts authenticator secrets and creates standard enrollment URIs", async () => {
  const env = { TOTP_ENCRYPTION_KEY: "a-stable-test-key" };
  const secret = "JBSWY3DPEHPK3PXP";
  const encrypted = await encryptTotpSecret(env, secret);

  assert.notEqual(encrypted, secret);
  assert.equal(await decryptTotpSecret(env, encrypted), secret);
  assert.match(
    createTotpUri(secret, "user@example.com"),
    /^otpauth:\/\/totp\/SKR%20Vegetables%3Auser%40example\.com\?/,
  );
});
