import { configureStore } from "@reduxjs/toolkit";
import { reducer as formReducer } from "redux-form";
import authReducer from "./authSlice";
import billReducer from "./billSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    bills: billReducer,
    form: formReducer,
  },
});