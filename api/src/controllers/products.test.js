import assert from "node:assert/strict";
import test from "node:test";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "./products.js";

const requestWithBody = (body) => ({ json: async () => body });

test("lists active products by name without exposing product keys", async () => {
  let bindings;
  const env = {
    DB: {
      prepare: (query) => ({
        bind: (...values) => {
          bindings = values;
          assert.match(query, /WHERE \(\? = 1 OR is_active = 1\)/);
          assert.match(query, /AND name LIKE \?/);
          assert.doesNotMatch(query, /product_key/);
          return { all: async () => ({
            results: [{ id: 1, name: "Amla", sort_order: 1, is_active: 1 }],
          }) };
        },
      }),
    },
  };
  const response = await getProducts(env, new URL("https://example.test/products?search=am"));
  assert.deepEqual(await response.json(), {
    products: [{ id: 1, name: "Amla", sortOrder: 1, status: "Active" }],
  });
  assert.deepEqual(bindings, [0, "%am%"]);
});

test("includes inactive products only when requested by product management", async () => {
  let activeFilter;
  const env = {
    DB: {
      prepare: () => ({
        bind: (includeInactive) => {
          activeFilter = includeInactive;
          return { all: async () => ({
            results: [{ id: 2, name: "Old product", sort_order: 2, is_active: 0 }],
          }) };
        },
      }),
    },
  };
  const response = await getProducts(
    env,
    new URL("https://example.test/products?includeInactive=true"),
  );
  assert.equal(activeFilter, 1);
  assert.deepEqual(await response.json(), {
    products: [{ id: 2, name: "Old product", sortOrder: 2, status: "Inactive" }],
  });
});

test("creates and updates products with the active checkbox value", async () => {
  const statements = [];
  const env = {
    DB: {
      prepare: (query) => ({
        first: async () => ({ value: 6 }),
        bind: (...values) => ({
          first: async () => {
            statements.push({ query, values });
            if (query.includes("WHERE name = ?")) return null;
            if (query.includes("lower(name)")) return null;
            if (query.trimStart().startsWith("INSERT INTO products")) return { id: 6 };
            if (query.trimStart().startsWith("SELECT id, name, sort_order")) {
              return { id: 6, name: "Lime", sort_order: 6, is_active: 0 };
            }
            if (query.trimStart().startsWith("SELECT id, is_active")) return { id: 6, is_active: 0 };
            if (query.trimStart().startsWith("UPDATE products SET name")) {
              return {
                id: 6,
                name: values[0],
                sort_order: 6,
                is_active: values[1],
              };
            }
            return null;
          },
        }),
      }),
    },
  };
  const created = await createProduct(
    requestWithBody({ name: " Lime ", isActive: false }),
    env,
  );
  assert.equal(created.status, 201);
  assert.deepEqual(await created.json(), {
    product: { id: 6, name: "Lime", sortOrder: 6, status: "Inactive" },
  });
  assert.deepEqual(
    statements.find(({ query }) => query.trimStart().startsWith("INSERT INTO products")).values,
    ["Lime", 6, 0],
  );

  const updated = await updateProduct(
    requestWithBody({ name: "Lime", isActive: true }),
    env,
    "6",
  );
  assert.deepEqual(await updated.json(), {
    product: { id: 6, name: "Lime", sortOrder: 6, status: "Active" },
  });
  assert.deepEqual(
    statements.find(({ query }) => query.trimStart().startsWith("UPDATE products SET name")).values,
    ["Lime", 1, 6],
  );
});

test("rejects duplicate active names", async () => {
  const env = {
    DB: {
      prepare: (query) => ({
        bind: () => ({
          first: async () => (query.includes("lower(name)") ? { id: 1 } : null),
        }),
      }),
    },
  };
  const duplicate = await createProduct(
    requestWithBody({ name: "lime", isActive: true }),
    env,
  );
  assert.equal(duplicate.status, 409);
});

test("permanently deletes a product and clears its invoice foreign keys", async () => {
  let statements;
  const env = {
    DB: {
      prepare: (query) => ({
        bind: (...values) => ({ query, values }),
      }),
      batch: async (queries) => {
        statements = queries;
        return [{ meta: { changes: 1 } }, { meta: { changes: 1 } }];
      },
    },
  };
  const response = await deleteProduct(env, "8");
  assert.equal(response.status, 204);
  assert.deepEqual(statements.map(({ query, values }) => ({ query, values })), [
    {
      query: "UPDATE invoice_items SET product_id = NULL WHERE product_id = ?",
      values: [8],
    },
    {
      query: "DELETE FROM products WHERE id = ?",
      values: [8],
    },
  ]);
});
