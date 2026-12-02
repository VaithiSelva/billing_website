import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import DashboardLayout from "../components/DashboardLayout/DashboardLayout";
import LoginPage from "../pages/Login/LoginPage";
import DashboardPage from "../pages/Dashboard/DashboardPage";
import CreateBillPage from "../pages/CreateBill/CreateBillPage";
import ViewAllBillsPage from "../pages/ViewAllBills/ViewAllBillsPage";
import DownloadAllBillsPage from "../pages/DownloadAllBills/DownloadAllBillsPage";
import DeleteAllBillsPage from "../pages/DeleteAllBills/DeleteAllBillsPage";

const AppRoutes = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="create-bill" element={<CreateBillPage />} />
          <Route path="bills" element={<ViewAllBillsPage />} />
          <Route path="downloads" element={<DownloadAllBillsPage />} />
          <Route path="delete-bills" element={<DeleteAllBillsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>
);

export default AppRoutes;
