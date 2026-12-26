import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import DashboardLayout from "../components/DashboardLayout/DashboardLayout";
import LoginPage from "../pages/Account/Login/LoginPage";
import DashboardPage from "../pages/Dashboard/DashboardPage";
import CreateBillPage from "../pages/Invoice/Create/CreateBillPage";
import ViewAllBillsPage from "../pages/Invoice/List/ViewAllBillsPage";
import ViewBillPage from "../pages/Invoice/View/ViewBillPage";
import EditBillPage from "../pages/Invoice/Edit/EditBillPage";
import DeleteAllBillsPage from "../pages/Invoice/DeleteAll/DeleteAllBillsPage";
import ProfilePage from "../pages/Account/Profile/ProfilePage";
import ChangePasswordPage from "../pages/Account/ChangePassword/ChangePasswordPage";
import CustomerListPage from "../pages/Customer/List/CustomerListPage";
import TodaySalesPage from "../pages/Reports/TodaySales/TodaySalesPage";
import DailyLimitPage from "../pages/DailyLimit/DailyLimitPage";
import CustomerDashboardPage from "../pages/Customer/View/CustomerDashboardPage";
import UsersPage from "../pages/Account/Users/UsersPage";
import ProductsPage from "../pages/Products/ProductsPage";

const ProfileRoute = () => {
  const [searchParams] = useSearchParams();
  if (searchParams.get("section") === "password") {
    return <Navigate to="/dashboard/change-password" replace />;
  }
  return <ProfilePage />;
};

const AppRoutes = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/admin-account-recovery" element={<LoginPage mode="admin-account-recovery" />} />
      <Route path="/forgot-password" element={<LoginPage mode="forgot-password" />} />
      <Route path="/verify-otp" element={<LoginPage mode="verify-otp" />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="create-bill" element={<CreateBillPage />} />
          <Route path="bills" element={<ViewAllBillsPage />} />
          <Route path="bills/:billId" element={<ViewBillPage />} />
          <Route path="bills/:billId/edit" element={<EditBillPage />} />
          <Route path="delete-bills" element={<DeleteAllBillsPage />} />
          <Route path="profile" element={<ProfileRoute />} />
          <Route path="change-password" element={<ChangePasswordPage />} />
          <Route path="customers" element={<CustomerListPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="customers/:customerId" element={<CustomerDashboardPage />} />
          <Route path="reports/today" element={<TodaySalesPage />} />
          <Route path="daily-limit" element={<DailyLimitPage />} />
          <Route path="users" element={<UsersPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>
);

export default AppRoutes;
