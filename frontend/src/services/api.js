const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "/api" : "")
).replace(/\/+$/, "");
export const apiConfigured = Boolean(API_BASE_URL);

export const apiRequest = async (path, options = {}) => {
  if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL is not configured.");
  }

  const response = await fetch(`${API_BASE_URL}/${path.replace(/^\/+/, "")}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    credentials: "include",
  });
  const responseText = await response.text();
  let result = null;
  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      result = { message: responseText };
    }
  }

  if (!response.ok) {
    throw new Error(result?.message || `Request failed with status ${response.status}.`);
  }
  return result;
};

export const submitRequest = async (url, values) => {
  const result = await apiRequest(url, {
    method: "POST",
    body: JSON.stringify(values),
  });
  return result?.user || result;
};

export const restoreSessionRequest = async () => {
  const result = await apiRequest("/auth/session");
  return result?.user || result;
};

export const logoutRequest = () => apiRequest("/logout", { method: "POST" });

export const fetchBillsRequest = async (filters = {}) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value != null) params.set(key, String(value));
  }
  const query = params.size ? `?${params.toString()}` : "";
  const result = await apiRequest(`/bills${query}`);
  const bills = Array.isArray(result) ? result : result?.bills;
  if (!Array.isArray(bills)) {
    throw new Error("The bills API response must contain a bills array.");
  }
  return {
    bills,
    pagination: result?.pagination || { page: 1, limit: bills.length, total: bills.length, pages: 1 },
  };
};

export const fetchAllBillsRequest = async (filters = {}) => {
  const bills = [];
  let page = 1;
  let pages = 1;
  do {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== "" && value != null) params.set(key, String(value));
    }
    params.set("page", String(page));
    params.set("limit", "100");
    const result = await apiRequest(`/bills/export?${params.toString()}`);
    if (!Array.isArray(result?.bills) || !result?.pagination) {
      throw new Error("The invoice export API response is invalid.");
    }
    bills.push(...result.bills);
    pages = result.pagination.pages;
    page += 1;
  }
  while (page <= pages);
  return bills;
};

export const fetchDashboardSummaryRequest = async () => {
  const result = await apiRequest("/dashboard/summary");
  if (!result?.summary) {
    throw new Error("The dashboard summary API response is invalid.");
  }
  return result.summary;
};

export const createBillRequest = async (bill) => {
  const result = await apiRequest("/bills", {
    method: "POST",
    body: JSON.stringify(bill),
  });
  return result?.bill || result;
};

export const fetchBillRequest = async (id) => {
  const result = await apiRequest(`/bills/${encodeURIComponent(id)}`);
  if (!result?.bill) {
    throw new Error("The invoice API response is invalid.");
  }
  return result.bill;
};

export const updateBillRequest = async (bill) => {
  const result = await apiRequest(`/bills/${encodeURIComponent(bill.id)}`, {
    method: "PUT",
    body: JSON.stringify(bill),
  });
  return result?.bill || result;
};

export const deleteBillRequest = (id) => apiRequest(`/bills/${encodeURIComponent(id)}`, {
  method: "DELETE",
});

export const deleteAllBillsRequest = () => apiRequest("/bills", {
  method: "DELETE",
});
