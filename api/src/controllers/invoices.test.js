import assert from "node:assert/strict";
import test from "node:test";
import { createInvoiceRequest } from "./invoices.js";

const requestWithBill = (product) => ({
  json: async () => ({
    customerName: "Customer",
    customerAddress: "",
    customerPhone: "1234567890",
    date: "2025-01-01",
    products: [{ weight: 1, bags: 1, price: 10, ...product }],
  }),
});

test("new invoices require an active product ID rather than a product key", async () => {
  const response = await createInvoiceRequest(
    requestWithBill({ productKey: "PRD-000001", productName: "Lime" }),
    {},
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    message: "Select an active product from the product list.",
  });
});

test("invoice items are resolved by their numeric product ID", async () => {
  let query;
  let bindings;
  const env = {
    DB: {
      prepare: (statement) => {
        query = statement;
        return {
          bind: (...values) => {
            bindings = values;
            return { first: async () => null };
          },
        };
      },
    },
  };
  const response = await createInvoiceRequest(
    requestWithBill({ productId: 42 }),
    env,
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { message: "Unknown product ID: 42" });
  assert.match(query, /WHERE id = \? AND is_active = 1/);
  assert.deepEqual(bindings, [42]);
});
