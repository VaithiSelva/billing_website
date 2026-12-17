import assert from "node:assert/strict";
import test from "node:test";
import { getTodaySales } from "./reports.js";

test("paginates today's invoice rows and returns the total count", async () => {
  const statements = [];
  const env = {
    DB: {
      prepare(query) {
        return {
          bind(...bindings) {
            statements.push({ query, bindings });
            return {
              first: async () => ({ total_invoices: 25, total_sales: 1250 }),
              all: async () => ({ results: [{ invoice_number: "INV-000016" }] }),
            };
          },
        };
      },
    },
  };

  const response = await getTodaySales(env, new URL("https://example.test/reports/today?page=2&limit=10"));
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.totalInvoices, 25);
  assert.deepEqual(body.pagination, { page: 2, limit: 10, total: 25, pages: 3 });
  assert.deepEqual(body.invoices, [{ invoice_number: "INV-000016" }]);
  assert.deepEqual(statements[1].bindings.slice(1), [10, 10]);
});

test("rejects invalid today-sales pagination parameters", async () => {
  const response = await getTodaySales(
    { DB: { prepare: () => { throw new Error("Database should not be queried."); } } },
    new URL("https://example.test/reports/today?page=0&limit=101"),
  );

  assert.equal(response.status, 400);
  assert.match((await response.json()).message, /Page must be positive/);
});
