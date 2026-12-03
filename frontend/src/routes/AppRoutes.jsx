import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import DashboardLayout from "../components/DashboardLayout/DashboardLayout";
import LoginPage from "../pages/Login/LoginPage";
import DashboardPage from "../pages/Dashboard/DashboardPage";
import CreateBillPage from "../pages/CreateBill/CreateBillPage";
import ViewAllBillsPage from "../pages/ViewAllBills/ViewAllBillsPage";
import ViewBillPage from "../pages/ViewBill/ViewBillPage";
import EditBillPage from "../pages/EditBill/EditBillPage";
import DownloadAllBillsPage from "../pages/DownloadAllBills/DownloadAllBillsPage";
import DeleteAllBillsPage from "../pages/DeleteAllBills/DeleteAllBillsPage";
import ProfilePage from "../pages/Profile/ProfilePage";

const AppRoutes = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="create-bill" element={<CreateBillPage />} />
          <Route path="bills" element={<ViewAllBillsPage />} />
          <Route path="bills/:billId" element={<ViewBillPage />} />
          <Route path="bills/:billId/edit" element={<EditBillPage />} />
          <Route path="downloads" element={<DownloadAllBillsPage />} />
          <Route path="delete-bills" element={<DeleteAllBillsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>
);

export default AppRoutes;
