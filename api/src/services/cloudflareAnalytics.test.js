import assert from "node:assert/strict";
import test from "node:test";
import { getCloudflareDailyUsage } from "./cloudflareAnalytics.js";

test("aggregates live Worker and D1 metrics for the configured account", async () => {
  let request;
  const fetchImpl = async (url, options) => {
    request = { url, options };
    return {
      ok: true,
      json: async () => ({
        data: {
          viewer: {
            accounts: [{
              workersInvocationsAdaptive: [
                { sum: { requests: 12 } },
                { sum: { requests: 8 } },
              ],
              d1AnalyticsAdaptiveGroups: [
                { sum: { rowsRead: 120, rowsWritten: 4 } },
                { sum: { rowsRead: 30, rowsWritten: 2 } },
              ],
              d1StorageAdaptiveGroups: [
                { dimensions: { databaseId: "db-1" }, max: { databaseSizeBytes: 100 } },
                { dimensions: { databaseId: "db-1" }, max: { databaseSizeBytes: 110 } },
                { dimensions: { databaseId: "db-2" }, max: { databaseSizeBytes: 50 } },
                { dimensions: { databaseId: "db-2" }, max: { databaseSizeBytes: 70 } },
              ],
            }],
          },
        },
      }),
    };
  };

  const usage = await getCloudflareDailyUsage({
    ACCOUNT_ID: "account-id",
    D1_DATABASE_ID: "db-1",
    CLOUDFLARE_API_TOKEN: "test-token",
  }, fetchImpl);

  assert.equal(usage.workers.totalRequests, 20);
  assert.equal(usage.workers.dailyLimit, 100000);
  assert.equal(usage.d1.rowsRead, 150);
  assert.equal(usage.d1.rowsWritten, 6);
  assert.equal(usage.d1.storageBytes, 110);
  assert.equal(usage.d1.storageLimitBytes, 500 * 1024 * 1024);
  assert.equal(request.options.headers.Authorization, "Bearer test-token");
  assert.equal(request.url, "https://api.cloudflare.com/client/v4/graphql");
  assert.equal(JSON.parse(request.options.body).variables.accountTag, "account-id");
});

test("reports missing Cloudflare runtime credentials", async () => {
  await assert.rejects(
    getCloudflareDailyUsage({ ACCOUNT_ID: "account-id", D1_DATABASE_ID: "db-1" }),
    /CLOUDFLARE_API_TOKEN secret, ACCOUNT_ID, and D1_DATABASE_ID variables/,
  );
});

test("surfaces GraphQL errors instead of returning empty usage", async () => {
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({ errors: [{ message: "Analytics permission is required." }] }),
  });

  await assert.rejects(
    getCloudflareDailyUsage({
      ACCOUNT_ID: "account-id",
      D1_DATABASE_ID: "db-1",
      CLOUDFLARE_API_TOKEN: "test-token",
    }, fetchImpl),
    /Analytics permission is required/,
  );
});
