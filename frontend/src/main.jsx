import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { Slide, ToastContainer } from "react-toastify";
import { store } from "./redux/store";
import App from "./App";
import "./styles/variables.css";
import "react-toastify/dist/ReactToastify.css";
import "./styles/toastify.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
      <ToastContainer
        position="top-right"
        autoClose={4000}
        closeOnClick
        draggable
        hideProgressBar
        limit={3}
        newestOnTop
        pauseOnFocusLoss
        pauseOnHover
        theme="light"
        transition={Slide}
      />
    </Provider>
  </React.StrictMode>,
);