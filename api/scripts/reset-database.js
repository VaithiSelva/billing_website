import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const [target, startingInvoiceNumber, ...extraArgs] = process.argv.slice(2);
if (!["local", "remote"].includes(target) || extraArgs.length > 0) {
  console.error("Usage: npm run db:reset:<local|remote> -- <starting-invoice-number>");
  process.exit(1);
}

if (!/^\d+$/.test(startingInvoiceNumber || "")) {
  console.error("Starting invoice number must be a positive safe integer.");
  process.exit(1);
}

const startingValue = Number(startingInvoiceNumber);
if (!Number.isSafeInteger(startingValue) || startingValue < 1) {
  console.error("Starting invoice number must be a positive safe integer.");
  process.exit(1);
}

const placeholder = "__STARTING_INVOICE_NUMBER__";
const resetSql = readFileSync(
  new URL("../manual-migrations/reset_business_data.sql", import.meta.url),
  "utf8",
);
if (!resetSql.includes(placeholder)) {
  throw new Error("Reset SQL is missing the starting invoice number placeholder.");
}

const wranglerPath = fileURLToPath(
  new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url),
);
const apiDirectory = fileURLToPath(new URL("..", import.meta.url));
const result = spawnSync(
  process.execPath,
  [
    wranglerPath,
    "d1",
    "execute",
    "billing_website",
    target === "remote" ? "--remote" : "--local",
    "--command",
    resetSql.replaceAll(placeholder, String(startingValue)),
  ],
  { cwd: apiDirectory, stdio: "inherit" },
);

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
if (result.status === 0) {
  console.log(`Next invoice number set to SKR-${String(startingValue).padStart(7, "0")}.`);
}
