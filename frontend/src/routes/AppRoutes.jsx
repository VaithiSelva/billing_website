import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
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
import CustomerListPage from "../pages/Customer/List/CustomerListPage";
import TodaySalesPage from "../pages/Reports/TodaySales/TodaySalesPage";
import DailyLimitPage from "../pages/DailyLimit/DailyLimitPage";
import CustomerDashboardPage from "../pages/Customer/View/CustomerDashboardPage";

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
          <Route path="delete-bills" element={<DeleteAllBillsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="customers" element={<CustomerListPage />} />
          <Route path="customers/:customerId" element={<CustomerDashboardPage />} />
          <Route path="reports/today" element={<TodaySalesPage />} />
          <Route path="daily-limit" element={<DailyLimitPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>
);

export default AppRoutes;
