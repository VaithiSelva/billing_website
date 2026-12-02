const DEMO_EMAIL = "admin@gmail.com";
const DEMO_PASSWORD = "Admin@123";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");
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
  if (apiConfigured) {
    const result = await apiRequest(url, {
      method: "POST",
      body: JSON.stringify(values),
    });
    return result?.user || result;
  }

  if (url !== "/login") {
    throw new Error(`No demo API is configured for ${url}.`);
  }
  await new Promise((resolve) => window.setTimeout(resolve, 450));

  if (values.email !== DEMO_EMAIL || values.password !== DEMO_PASSWORD) {
    throw new Error("The email or password is incorrect. Please try again.");
  }

  return {
    id: "demo-admin",
    name: "Admin User",
    email: DEMO_EMAIL,
    role: "Administrator",
  };
};

export const fetchBillsRequest = async () => {
  const result = await apiRequest("/bills");
  const bills = Array.isArray(result) ? result : result?.bills;
  if (!Array.isArray(bills)) {
    throw new Error("The bills API response must contain a bills array.");
  }
  return bills;
};

export const createBillRequest = async (bill) => {
  const result = await apiRequest("/bills", {
    method: "POST",
    body: JSON.stringify(bill),
  });
  return result?.bill || result;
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
