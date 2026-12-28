import assert from "node:assert/strict";
import test from "node:test";
import { formatInvoiceNumber } from "./invoices.js";

test("formats invoice numbers with the SKR prefix and seven digits", () => {
  assert.equal(formatInvoiceNumber(5001), "SKR-0005001");
  assert.equal(formatInvoiceNumber(1), "SKR-0000001");
});
