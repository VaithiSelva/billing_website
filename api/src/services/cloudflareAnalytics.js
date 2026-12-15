const GRAPHQL_ENDPOINT = "https://api.cloudflare.com/client/v4/graphql";

const DAILY_USAGE_QUERY = `
  query DailyUsage($accountTag: string!, $start: string!, $end: string!, $date: Date!) {
    viewer {
      accounts(filter: { accountTag: $accountTag }) {
        workersInvocationsAdaptive(
          limit: 10000
          filter: { datetime_geq: $start, datetime_leq: $end }
        ) {
          sum {
            requests
          }
        }
        d1AnalyticsAdaptiveGroups(
          limit: 10000
          filter: { date_geq: $date, date_leq: $date }
        ) {
          sum {
            rowsRead
            rowsWritten
          }
        }
        d1StorageAdaptiveGroups(
          limit: 10000
          filter: { date_geq: $date, date_leq: $date }
        ) {
          max {
            databaseSizeBytes
          }
          dimensions {
            databaseId
          }
        }
      }
    }
  }
`;

const total = (rows, field) => rows.reduce(
  (sum, row) => sum + (Number(row?.sum?.[field]) || 0),
  0,
);

const getStorageBytes = (rows) => {
  const maximumByDatabase = new Map();
  for (const row of rows) {
    const databaseId = row?.dimensions?.databaseId;
    const size = Number(row?.max?.databaseSizeBytes);
    if (!databaseId || !Number.isFinite(size)) continue;
    maximumByDatabase.set(databaseId, Math.max(maximumByDatabase.get(databaseId) || 0, size));
  }
  return [...maximumByDatabase.values()].reduce((sum, size) => sum + size, 0);
};

const utcDayRange = (now) => {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
  return {
    date: start.toISOString().slice(0, 10),
    start: start.toISOString(),
    end: end.toISOString(),
  };
};

export const getCloudflareDailyUsage = async (env, fetchImpl = fetch) => {
  const token = env.CLOUDFLARE_API_TOKEN;
  const accountId = env.ACCOUNT_ID;
  if (!token || !accountId) {
    throw new Error("Cloudflare analytics is not configured. Set the CLOUDFLARE_API_TOKEN secret and ACCOUNT_ID variable.");
  }

  const range = utcDayRange(new Date());
  const response = await fetchImpl(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query: DAILY_USAGE_QUERY,
      variables: {
        accountTag: accountId,
        start: range.start,
        end: range.end,
        date: range.date,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Cloudflare Analytics API request failed with status ${response.status}.`);
  }

  const result = await response.json();
  if (result.errors?.length) {
    throw new Error(`Cloudflare Analytics query failed: ${result.errors.map((error) => error.message).join("; ")}`);
  }

  const account = result.data?.viewer?.accounts?.[0];
  if (!account) {
    throw new Error("Cloudflare Analytics returned no data for the configured account.");
  }

  const workerRows = account.workersInvocationsAdaptive || [];
  const d1Rows = account.d1AnalyticsAdaptiveGroups || [];
  const storageRows = account.d1StorageAdaptiveGroups || [];

  return {
    date: range.date,
    workers: {
      totalRequests: total(workerRows, "requests"),
      dailyLimit: 100000,
    },
    d1: {
      rowsRead: total(d1Rows, "rowsRead"),
      rowsReadLimit: 5000000,
      rowsWritten: total(d1Rows, "rowsWritten"),
      rowsWrittenLimit: 100000,
      storageBytes: getStorageBytes(storageRows),
      storageLimitBytes: 5 * 1024 * 1024 * 1024,
    },
  };
};
