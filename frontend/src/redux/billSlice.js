import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";
import {
  apiConfigured,
  createBillRequest,
  deleteAllBillsRequest,
  deleteBillRequest,
  fetchBillsRequest,
  updateBillRequest,
} from "../services/api";

export const MAX_BILLS = 50;

const sampleBills = [
  {
    id: "BILL-1048",
    customerName: "Aarav Patel",
    customerPhone: "+1 (415) 555-0182",
    date: "2026-11-28",
    products: [
      { productName: "Wireless Keyboard", quantity: 1, price: 89 },
      { productName: "USB-C Hub", quantity: 2, price: 34.5 },
    ],
    subtotal: 158,
    total: 158,
  },
  {
    id: "BILL-1047",
    customerName: "Mia Thompson",
    customerPhone: "+1 (415) 555-0126",
    date: "2026-11-27",
    products: [{ productName: "Monitor Stand", quantity: 2, price: 74.5 }],
    subtotal: 149,
    total: 149,
  },
  {
    id: "BILL-1046",
    customerName: "Noah Williams",
    customerPhone: "+1 (415) 555-0157",
    date: "2026-11-25",
    products: [
      { productName: "Desk Lamp", quantity: 1, price: 58 },
      { productName: "Notebook Set", quantity: 3, price: 12 },
    ],
    subtotal: 94,
    total: 94,
  },
  {
    id: "BILL-1045",
    customerName: "Sofia Chen",
    customerPhone: "+1 (415) 555-0193",
    date: "2026-11-22",
    products: [{ productName: "Ergonomic Chair", quantity: 1, price: 325 }],
    subtotal: 325,
    total: 325,
  },
  {
    id: "BILL-1044",
    customerName: "Ethan Brooks",
    customerPhone: "+1 (415) 555-0134",
    date: "2026-11-20",
    products: [{ productName: "Laptop Sleeve", quantity: 2, price: 42 }],
    subtotal: 84,
    total: 84,
  },
];

export const fetchBills = createAsyncThunk("bills/fetch", fetchBillsRequest);

export const createBill = createAsyncThunk("bills/create", async (bill, { getState }) => {
  const { bills, nextInvoiceNumber } = getState().bills;
  if (bills.length >= MAX_BILLS) {
    throw new Error("The maximum limit of 50 bills has been reached.");
  }

  let invoiceNumber = nextInvoiceNumber || 1;
  let id = `INV-${String(invoiceNumber).padStart(3, "0")}`;
  while (bills.some((existingBill) => existingBill.id === id)) {
    invoiceNumber += 1;
    id = `INV-${String(invoiceNumber).padStart(3, "0")}`;
  }

  const billWithId = { ...bill, id };
  if (!apiConfigured) return billWithId;
  const savedBill = await createBillRequest(billWithId);
  return { ...billWithId, ...(savedBill || {}) };
});

export const updateBill = createAsyncThunk("bills/update", async (bill, { getState }) => {
  if (!apiConfigured) return bill;
  const savedBill = await updateBillRequest(bill);
  const existingBill = getState().bills.bills.find((item) => item.id === bill.id);
  return { ...existingBill, ...bill, ...(savedBill || {}) };
});

export const deleteBill = createAsyncThunk("bills/delete", async (id) => {
  if (apiConfigured) await deleteBillRequest(id);
  return id;
});

export const deleteAllBills = createAsyncThunk("bills/deleteAll", async () => {
  if (apiConfigured) await deleteAllBillsRequest();
});

const billSlice = createSlice({
  name: "bills",
  initialState: {
    bills: apiConfigured ? [] : sampleBills,
    downloadConfirmed: false,
    nextInvoiceNumber: 1,
    loading: false,
    error: "",
  },
  reducers: {
    confirmBillsDownloaded: (state) => {
      state.downloadConfirmed = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBills.fulfilled, (state, action) => {
        state.bills = action.payload;
      })
      .addCase(createBill.fulfilled, (state, action) => {
        if (state.bills.length >= MAX_BILLS) return;
        state.bills.unshift(action.payload);
        state.downloadConfirmed = false;
        state.nextInvoiceNumber += 1;
      })
      .addCase(updateBill.fulfilled, (state, action) => {
        const index = state.bills.findIndex((bill) => bill.id === action.payload.id);
        if (index !== -1) state.bills[index] = action.payload;
      })
      .addCase(deleteBill.fulfilled, (state, action) => {
        state.bills = state.bills.filter((bill) => bill.id !== action.payload);
      })
      .addCase(deleteAllBills.fulfilled, (state) => {
        state.bills = [];
      })
      .addMatcher(
        isAnyOf(
          fetchBills.pending,
          createBill.pending,
          updateBill.pending,
          deleteBill.pending,
          deleteAllBills.pending,
        ),
        (state) => {
          state.loading = true;
          state.error = "";
        },
      )
      .addMatcher(
        isAnyOf(
          fetchBills.fulfilled,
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
          fetchBills.rejected,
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

export const { confirmBillsDownloaded } = billSlice.actions;
export default billSlice.reducer;
