const bytesToHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

export const sha256Hex = async (value) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return bytesToHex(new Uint8Array(digest));
};

export const randomHex = (length = 32) => {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return bytesToHex(bytes);
};

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

const base32Encode = (bytes) => {
  let bits = 0;
  let value = 0;
  let encoded = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      encoded += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) encoded += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return encoded;
};

const base32Decode = (value) => {
  let bits = 0;
  let buffer = 0;
  const bytes = [];
  for (const character of value.toUpperCase().replace(/=+$/, "")) {
    const digit = BASE32_ALPHABET.indexOf(character);
    if (digit < 0) throw new Error("Invalid TOTP secret.");
    buffer = (buffer << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      bytes.push((buffer >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(bytes);
};

export const generateTotpSecret = () =>
  base32Encode(crypto.getRandomValues(new Uint8Array(20)));

export const createTotpUri = (secret, email, issuer = "SKR Vegetables") => {
  const label = encodeURIComponent(`${issuer}:${email}`);
  const query = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: "6",
    period: "30",
  });
  return `otpauth://totp/${label}?${query.toString()}`;
};

export const verifyTotp = async (secret, code, now = Date.now(), lastCounter = -1) => {
  if (!/^\d{6}$/.test(String(code))) return null;
  const key = await crypto.subtle.importKey(
    "raw",
    base32Decode(secret),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const currentCounter = Math.floor(now / 30000);
  for (const counter of [currentCounter, currentCounter - 1, currentCounter + 1]) {
    if (counter <= lastCounter || counter < 0) continue;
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
    const candidate = String(binary % 1000000).padStart(6, "0");
    let difference = candidate.length ^ code.length;
    for (let index = 0; index < candidate.length; index += 1) {
      difference |= candidate.charCodeAt(index) ^ code.charCodeAt(index);
    }
    if (difference === 0) return counter;
  }
  return null;
};

const totpEncryptionKey = async (env) => {
  if (!env.TOTP_ENCRYPTION_KEY) {
    throw new Error("TOTP_ENCRYPTION_KEY is not configured.");
  }
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(env.TOTP_ENCRYPTION_KEY),
  );
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
};

export const encryptTotpSecret = async (env, secret) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await totpEncryptionKey(env);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(secret),
  );
  const encode = (bytes) => btoa(String.fromCharCode(...bytes));
  return `${encode(iv)}.${encode(new Uint8Array(encrypted))}`;
};

export const decryptTotpSecret = async (env, encryptedSecret) => {
  if (typeof encryptedSecret !== "string") throw new Error("Stored TOTP secret is invalid.");
  const [ivText, valueText] = encryptedSecret.split(".");
  if (!ivText || !valueText) throw new Error("Stored TOTP secret is invalid.");
  const decode = (value) => Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
  const key = await totpEncryptionKey(env);
  const secret = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decode(ivText) },
    key,
    decode(valueText),
  );
  return new TextDecoder().decode(secret);
};

export const hashPassword = async (password) => {
  if (password.length < 12 || password.length > 1024) throw new Error("Password must be 12 to 1024 characters.");
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)
    || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new Error("Password must contain uppercase, lowercase, number, and symbol.");
  }
  const iterations = 100000;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const derived = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    hash: "SHA-256",
    salt,
    iterations,
  }, key, 256);
  const encodedSalt = btoa(String.fromCharCode(...salt));
  const encodedHash = btoa(String.fromCharCode(...new Uint8Array(derived)));
  return `pbkdf2-sha256$${iterations}$${encodedSalt}$${encodedHash}`;
};

export const verifyPassword = async (password, encodedHash) => {
  if (!encodedHash) return false;
  const [algorithm, iterationsText, saltText, expectedText] = encodedHash.split("$");
  const iterations = Number(iterationsText);
  if (algorithm !== "pbkdf2-sha256" || !Number.isInteger(iterations)
    || iterations < 100000 || iterations > 1000000
    || !saltText || !expectedText) return false;
  try {
    const salt = Uint8Array.from(atob(saltText), (character) => character.charCodeAt(0));
    const expected = Uint8Array.from(atob(expectedText), (character) => character.charCodeAt(0));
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
  } catch {
    return false;
  }
};
