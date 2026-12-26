import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchCustomersRequest } from "../services/api";

const queryKey = (search, limit) => `${limit}:${search}`;
const DEFAULT_QUERY = {
  customers: [],
  pagination: { page: 1, limit: 15, total: 0, pages: 0 },
  loading: true,
  loadingMore: false,
  error: "",
};

const fetchCustomers = createAsyncThunk(
  "customers/fetch",
  async ({ search, limit, page }, { rejectWithValue }) => {
    try {
      const result = await fetchCustomersRequest({ search, limit, page });
      return { key: queryKey(search, limit), page, result };
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : String(error));
    }
  },
  {
    condition: ({ search, limit }, { getState }) => {
      const query = getState().customers.queries[queryKey(search, limit)];
      return !query?.loading && !query?.loadingMore;
    },
  },
);

const emptyQuery = (limit) => ({
  customers: [],
  pagination: { page: 1, limit, total: 0, pages: 0 },
  loading: false,
  loadingMore: false,
  error: "",
});

const customerSlice = createSlice({
  name: "customers",
  initialState: { queries: {} },
  reducers: {
    removeCustomer: (state, action) => {
      Object.values(state.queries).forEach((query) => {
        const previousLength = query.customers.length;
        query.customers = query.customers.filter((customer) => customer.id !== action.payload);
        if (query.customers.length !== previousLength) {
          query.pagination.total = Math.max(0, query.pagination.total - 1);
          query.pagination.pages = Math.ceil(query.pagination.total / query.pagination.limit);
        }
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomers.pending, (state, action) => {
        const { search, limit, page } = action.meta.arg;
        const key = queryKey(search, limit);
        const query = state.queries[key] || (state.queries[key] = emptyQuery(limit));
        query.error = "";
        if (page === 1) {
          query.loading = true;
          query.pagination = { page: 1, limit, total: 0, pages: 0 };
        } else {
          query.loadingMore = true;
        }
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        const { key, page, result } = action.payload;
        const query = state.queries[key];
        if (page === 1) {
          query.customers = result.customers;
          query.loading = false;
        } else {
          const existingIds = new Set(query.customers.map((customer) => customer.id));
          query.customers.push(...result.customers.filter((customer) => !existingIds.has(customer.id)));
          query.loadingMore = false;
        }
        query.pagination = result.pagination || {
          page,
          limit: query.pagination.limit,
          total: result.customers.length,
          pages: page,
        };
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        if (action.meta.condition) return;
        const { search, limit } = action.meta.arg;
        const query = state.queries[queryKey(search, limit)];
        if (!query) return;
        query.loading = false;
        query.loadingMore = false;
        query.error = action.payload || action.error.message || "The customer request failed.";
      });
  },
});

export const { removeCustomer } = customerSlice.actions;
export const requestCustomers = (search, limit, page) => fetchCustomers({ search, limit, page });
export const selectCustomerQuery = (state, search, limit) => (
  state.customers.queries[queryKey(search, limit)] || DEFAULT_QUERY
);

export default customerSlice.reducer;
