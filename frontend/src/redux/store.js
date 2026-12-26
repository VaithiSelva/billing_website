import { configureStore } from "@reduxjs/toolkit";
import { reducer as formReducer } from "redux-form";
import authReducer from "./authSlice";
import billReducer from "./billSlice";
import customerReducer from "./customerSlice";
import productsReducer from "./productsSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    bills: billReducer,
    customers: customerReducer,
    products: productsReducer,
    form: formReducer,
  },
});