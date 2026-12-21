import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../../redux/authSlice";
import { logoutRequest } from "../../services/api";
import Sidebar from "../Sidebar/Sidebar";
import Header from "../Header/Header";
import Modal from "../Modal/Modal";
import Button from "../Button/Button";
import { InvoiceDownloadProvider } from "../InvoiceDownload/InvoiceDownloadContext";
import styles from "./style.module.css";

const pageDetails = {
  "/dashboard": ["Overview", "A clear view of your billing activity."],
  "/dashboard/create-bill": ["Create bill", "Create and save a customer invoice."],
  "/dashboard/bills": ["All bills", "Search, review, and manage your invoices."],
  "/dashboard/customers": ["Customers", "Search and manage customer records."],
  "/dashboard/reports/today": ["Today sales", "Review and download today's sales report."],
  "/dashboard/daily-limit": ["Daily limit", "Review usage and Cloudflare plan limits."],
  "/dashboard/delete-bills": ["Delete bills", "Review and manage your billing records."],
  "/dashboard/profile": ["Profile", "View your account and shop branding."],
};

const DashboardLayout = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [logoutError, setLogoutError] = useState("");
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const isEditingBill = /^\/dashboard\/bills\/[^/]+\/edit$/.test(pathname);
  const isViewingBill = /^\/dashboard\/bills\/[^/]+$/.test(pathname);
  const [title, description] = pageDetails[pathname] || (
    isEditingBill
      ? ["Edit bill", "Update the saved customer invoice."]
      : isViewingBill
        ? ["Bill details", "Review and download the saved invoice."]
        : pageDetails["/dashboard"]
  );

  const handleLogout = async () => {
    setLogoutError("");
    setLogoutConfirmOpen(false);
    try {
      await logoutRequest();
      dispatch(logout());
      navigate("/", { replace: true });
    } catch (requestError) {
      setLogoutError(requestError instanceof Error ? requestError.message : String(requestError));
    }
  };

  return (
    <div className={styles.layout}>
      <Sidebar
        open={menuOpen}
        onNavigate={() => setMenuOpen(false)}
        onLogout={() => setLogoutConfirmOpen(true)}
      />
      {menuOpen && <button className={styles.scrim} aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className={styles.main}>
        <Header title={title} description={description} user={user} onMenuClick={() => setMenuOpen(true)} />
        <main className={styles.content}>
          {logoutError && <div className={styles.requestError} role="alert">{logoutError}</div>}
          <div className={styles.pageTransition} key={pathname}>
            <InvoiceDownloadProvider>
              <Outlet />
            </InvoiceDownloadProvider>
          </div>
        </main>
      </div>
      {logoutConfirmOpen && (
        <Modal title="Log out?" onClose={() => setLogoutConfirmOpen(false)} size="small">
          <p>Are you sure you want to log out of your billing workspace?</p>
          <div className={styles.logoutActions}>
            <Button variant="secondary" onClick={() => setLogoutConfirmOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleLogout}>Log out</Button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default DashboardLayout;
