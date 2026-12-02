import { createSlice } from "@reduxjs/toolkit";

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

const billSlice = createSlice({
  name: "bills",
  initialState: { bills: sampleBills, downloadConfirmed: false, nextInvoiceNumber: 1 },
  reducers: {
    addBill: (state, action) => {
      if (state.bills.length >= MAX_BILLS) return;
      state.bills.unshift(action.payload);
      state.downloadConfirmed = false;
      state.nextInvoiceNumber += 1;
    },
    updateBill: (state, action) => {
      const index = state.bills.findIndex((bill) => bill.id === action.payload.id);
      if (index !== -1) {
        state.bills[index] = { ...state.bills[index], ...action.payload };
      }
    },
    deleteBill: (state, action) => {
      state.bills = state.bills.filter((bill) => bill.id !== action.payload);
    },
    deleteAllBills: (state) => {
      state.bills = [];
    },
    confirmBillsDownloaded: (state) => {
      state.downloadConfirmed = true;
    },
  },
});

export const { addBill, updateBill, deleteBill, deleteAllBills, confirmBillsDownloaded } = billSlice.actions;

export const createBill = (bill) => (dispatch, getState) => {
  const { bills, nextInvoiceNumber } = getState().bills;
  if (bills.length >= MAX_BILLS) return null;

  let invoiceNumber = nextInvoiceNumber || 1;
  let id = `INV-${String(invoiceNumber).padStart(3, "0")}`;
  while (bills.some((existingBill) => existingBill.id === id)) {
    invoiceNumber += 1;
    id = `INV-${String(invoiceNumber).padStart(3, "0")}`;
  }

  const createdBill = { ...bill, id };
  dispatch(addBill(createdBill));
  return createdBill;
};

export default billSlice.reducer;
