import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";
import {
  createBillRequest,
  deleteAllBillsRequest,
  deleteBillRequest,
  fetchBillsRequest,
  updateBillRequest,
} from "../services/api";

export const fetchBills = createAsyncThunk("bills/fetch", fetchBillsRequest);
export const loadMoreBills = createAsyncThunk("bills/loadMore", fetchBillsRequest, {
  condition: (_, { getState }) => !getState().bills.loadingMore,
});
export const createBill = createAsyncThunk("bills/create", createBillRequest);

export const updateBill = createAsyncThunk("bills/update", async (bill, { getState }) => {
  const savedBill = await updateBillRequest(bill);
  const existingBill = getState().bills.bills.find((item) => item.id === bill.id);
  return { ...existingBill, ...bill, ...(savedBill || {}) };
});

export const deleteBill = createAsyncThunk("bills/delete", async (id) => {
  await deleteBillRequest(id);
  return id;
});

export const deleteAllBills = createAsyncThunk("bills/deleteAll", deleteAllBillsRequest);

const billSlice = createSlice({
  name: "bills",
  initialState: {
    bills: [],
    pagination: { page: 1, limit: 15, total: 0, pages: 0 },
    nextCursor: null,
    loading: false,
    loadingMore: false,
    error: "",
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchBills.pending, (state, action) => {
        state.currentFetchId = action.meta.requestId;
        state.loading = true;
        state.error = "";
      })
      .addCase(fetchBills.fulfilled, (state, action) => {
        if (state.currentFetchId !== action.meta.requestId) return;
        state.currentFetchId = null;
        state.bills = action.payload.bills;
        state.pagination = action.payload.pagination;
        state.nextCursor = action.payload.nextCursor;
        state.loading = false;
      })
      .addCase(loadMoreBills.pending, (state) => {
        state.loading = true;
        state.loadingMore = true;
        state.error = "";
      })
      .addCase(loadMoreBills.fulfilled, (state, action) => {
        const existingIds = new Set(state.bills.map((bill) => bill.id));
        state.bills = [
          ...state.bills,
          ...action.payload.bills.filter((bill) => !existingIds.has(bill.id)),
        ];
        state.pagination = action.payload.pagination;
        state.nextCursor = action.payload.nextCursor;
        state.loading = false;
        state.loadingMore = false;
      })
      .addCase(loadMoreBills.rejected, (state, action) => {
        state.loading = false;
        state.loadingMore = false;
        state.error = action.error.message || "The bill request failed.";
      })
      .addCase(createBill.fulfilled, (state, action) => {
        state.bills.unshift(action.payload);
        state.pagination.total += 1;
        state.pagination.pages = Math.ceil(state.pagination.total / state.pagination.limit);
      })
      .addCase(updateBill.fulfilled, (state, action) => {
        const index = state.bills.findIndex((bill) => bill.id === action.payload.id);
        if (index !== -1) state.bills[index] = action.payload;
      })
      .addCase(deleteBill.fulfilled, (state, action) => {
        state.bills = state.bills.filter((bill) => bill.id !== action.payload);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
        state.pagination.pages = Math.ceil(state.pagination.total / state.pagination.limit);
      })
      .addCase(deleteAllBills.fulfilled, (state) => {
        state.bills = [];
        state.pagination = { page: 1, limit: 15, total: 0, pages: 0 };
        state.loadingMore = false;
      })
      .addCase(deleteBill.pending, (state) => {
        state.error = "";
      })
      .addCase(fetchBills.rejected, (state, action) => {
        if (state.currentFetchId !== action.meta.requestId) return;
        state.currentFetchId = null;
        state.loading = false;
        state.error = action.error.message || "The bill request failed.";
      })
      .addMatcher(
        isAnyOf(
          createBill.pending,
          updateBill.pending,
          deleteAllBills.pending,
        ),
        (state) => {
          state.loading = true;
          state.error = "";
        },
      )
      .addMatcher(
        isAnyOf(
          createBill.fulfilled,
          updateBill.fulfilled,
          deleteBill.fulfilled,
          deleteAllBills.fulfilled,
        ),
        (state) => {
          state.loading = false;
        },
      )
      .addMatcher(
        isAnyOf(
          createBill.rejected,
          updateBill.rejected,
          deleteBill.rejected,
          deleteAllBills.rejected,
        ),
        (state, action) => {
          state.loading = false;
          state.error = action.error.message || "The bill request failed.";
        },
      );
  },
});

export default billSlice.reducer;
