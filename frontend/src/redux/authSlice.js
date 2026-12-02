import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { restoreSessionRequest } from "../services/api";

export const restoreSession = createAsyncThunk("auth/restoreSession", restoreSessionRequest);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    isAuthenticated: false,
    checkingSession: true,
  },
  reducers: {
    setCredentials: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.checkingSession = false;
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.checkingSession = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.checkingSession = false;
      })
      .addCase(restoreSession.rejected, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.checkingSession = false;
      });
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
