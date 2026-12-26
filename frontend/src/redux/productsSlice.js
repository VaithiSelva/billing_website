import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchProductsRequest } from "../services/api";

export const fetchAvailableProducts = createAsyncThunk(
  "products/fetchAvailable",
  () => fetchProductsRequest(),
  {
    condition: (_, { getState }) => getState().products.status !== "loading"
      && getState().products.status !== "succeeded",
  },
);

const productsSlice = createSlice({
  name: "products",
  initialState: {
    available: [],
    listed: [],
    status: "idle",
    error: "",
  },
  reducers: {
    setProductList: (state, action) => {
      state.listed = action.payload;
    },
    upsertAvailableProduct: (state, action) => {
      const product = action.payload;
      if (!product?.id) return;
      state.available = state.available.filter((item) => item.id !== product.id);
      if (product.status === "Active" || product.isActive === true) {
        state.available.push(product);
      }
    },
    removeAvailableProduct: (state, action) => {
      state.available = state.available.filter((product) => product.id !== action.payload);
      state.listed = state.listed.filter((product) => product.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAvailableProducts.pending, (state) => {
        state.status = "loading";
        state.error = "";
      })
      .addCase(fetchAvailableProducts.fulfilled, (state, action) => {
        state.available = action.payload;
        state.status = "succeeded";
      })
      .addCase(fetchAvailableProducts.rejected, (state, action) => {
        if (action.meta.condition) return;
        state.status = "failed";
        state.error = action.error.message || "The product request failed.";
      });
  },
});

export const { setProductList, upsertAvailableProduct, removeAvailableProduct } = productsSlice.actions;
export default productsSlice.reducer;
