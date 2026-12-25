const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api"
).replace(/\/+$/, "");
export const apiConfigured = Boolean(API_BASE_URL);

const inFlightGetRequests = new Map();

const executeApiRequest = async (path, options = {}) => {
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

export const apiRequest = (path, options = {}) => {
  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET" || options.signal) return executeApiRequest(path, options);

  const key = `${path}\n${options.credentials || "include"}\n${JSON.stringify(options.headers || {})}`;
  const existingRequest = inFlightGetRequests.get(key);
  if (existingRequest) return existingRequest;

  const request = executeApiRequest(path, options);
  inFlightGetRequests.set(key, request);
  request.then(
    () => inFlightGetRequests.delete(key),
    () => inFlightGetRequests.delete(key),
  );
  return request;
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
    nextCursor: result?.nextCursor || null,
  };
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

export const fetchProductsRequest = async (filters = {}) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value != null) params.set(key, String(value));
  }
  const result = await apiRequest(`/products${params.size ? `?${params}` : ""}`);
  if (!Array.isArray(result?.products)) {
    throw new Error("The products API response is invalid.");
  }
  return result.products;
};

export const createProductRequest = (product) => apiRequest("/products", {
  method: "POST",
  body: JSON.stringify(product),
}).then((result) => result?.product);

export const updateProductRequest = (id, product) => apiRequest(`/products/${encodeURIComponent(id)}`, {
  method: "PUT",
  body: JSON.stringify(product),
}).then((result) => result?.product);

export const deleteProductRequest = (id) => apiRequest(`/products/${encodeURIComponent(id)}`, {
  method: "DELETE",
});

export const fetchCustomersRequest = async (filters = {}) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value != null) params.set(key, String(value));
  }
  const result = await apiRequest(`/customers${params.size ? `?${params}` : ""}`);
  if (!Array.isArray(result?.customers)) {
    throw new Error("The customers API response is invalid.");
  }
  return result;
};

export const fetchCustomerRequest = (phone) =>
  apiRequest(`/customers/${encodeURIComponent(phone)}`).then((result) => result?.customer);

export const createCustomerRequest = (customer) =>
  apiRequest("/customers", {
    method: "POST",
    body: JSON.stringify(customer),
  }).then((result) => result?.customer);

export const fetchCustomerDashboardRequest = (customerId) =>
  apiRequest(`/customers/${encodeURIComponent(customerId)}/summary`);

export const updateCustomerRequest = (customerId, customer) =>
  apiRequest(`/customers/${encodeURIComponent(customerId)}`, {
    method: "PUT",
    body: JSON.stringify(customer),
  }).then((result) => result?.customer);

export const deleteCustomerRequest = (customerId) =>
  apiRequest(`/customers/${encodeURIComponent(customerId)}`, { method: "DELETE" });

export const fetchTodaySalesRequest = (filters = {}) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value != null) params.set(key, String(value));
  }
  return apiRequest(`/reports/today${params.size ? `?${params}` : ""}`);
};

export const fetchDailyLimitRequest = () => apiRequest("/daily-limit");

export const fetchUsersRequest = (filters = {}) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "" && value != null) params.set(key, String(value));
  }
  return apiRequest(`/users${params.size ? `?${params}` : ""}`);
};

export const createUserRequest = (user) => apiRequest("/users", {
  method: "POST",
  body: JSON.stringify(user),
});

export const updateUserRequest = (id, user) => apiRequest(`/users/${encodeURIComponent(id)}`, {
  method: "PATCH",
  body: JSON.stringify(user),
});

export const deleteUserRequest = (id) => apiRequest(`/users/${encodeURIComponent(id)}`, {
  method: "DELETE",
});

export const unlockUserRequest = (id) => apiRequest(`/users/${encodeURIComponent(id)}/unlock`, {
  method: "POST",
});

export const resetUserTotpRequest = (id) => apiRequest(`/users/${encodeURIComponent(id)}/totp/reset`, {
  method: "POST",
});
