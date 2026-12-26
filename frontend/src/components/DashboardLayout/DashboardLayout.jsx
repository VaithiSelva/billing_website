import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { logout } from "../../redux/authSlice";
import { logoutRequest } from "../../services/api";
import Sidebar from "../Sidebar/Sidebar";
import Header from "../Header/Header";
import Modal from "../Modal/Modal";
import Button from "../Button/Button";
import { InvoiceDownloadProvider } from "../InvoiceDownload/InvoiceDownloadContext";
import styles from "./style.module.css";

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

const pageDetails = {
  "/dashboard": ["Overview", "A clear view of your billing activity."],
  "/dashboard/create-bill": ["Create bill", "Create and save a customer invoice."],
  "/dashboard/bills": ["All bills", "Search, review, and manage your invoices."],
  "/dashboard/customers": ["Customers", "Search and manage customer records."],
  "/dashboard/products": ["Products", "Search and manage products available on invoices."],
  "/dashboard/reports/today": ["Today sales", "Review yesterday's and today's sales by product."],
  "/dashboard/daily-limit": ["Daily limit", "Review usage and Cloudflare plan limits."],
  "/dashboard/delete-bills": ["Delete bills", "Review and manage your billing records."],
  "/dashboard/profile": ["Profile & security", "Manage your account details and recovery codes."],
  "/dashboard/change-password": ["Change password", "Update your password and protect your account."],
  "/dashboard/users": ["Users", "Create and manage billing workspace accounts."],
};

const DashboardLayout = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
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

  useEffect(() => {
    let timeoutId;
    let signingOut = false;
    const activityEvents = [
      ["pointerdown", false],
      ["pointermove", false],
      ["keydown", false],
      ["scroll", true],
    ];

    const signOutForInactivity = async () => {
      if (signingOut) return;
      signingOut = true;
      try {
        await logoutRequest();
        toast.info("You were signed out after 30 minutes of inactivity.");
      } catch (requestError) {
        toast.error(
          `You were signed out locally, but the server could not confirm logout: ${
            requestError instanceof Error ? requestError.message : String(requestError)
          }`,
        );
      } finally {
        dispatch(logout());
        navigate("/", { replace: true });
      }
    };

    const resetTimeout = () => {
      if (signingOut) return;
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(signOutForInactivity, INACTIVITY_TIMEOUT_MS);
    };

    activityEvents.forEach(([eventName, capture]) => {
      window.addEventListener(eventName, resetTimeout, capture);
    });
    resetTimeout();

    return () => {
      window.clearTimeout(timeoutId);
      activityEvents.forEach(([eventName, capture]) => {
        window.removeEventListener(eventName, resetTimeout, capture);
      });
    };
  }, [dispatch, navigate]);

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    try {
      await logoutRequest();
      dispatch(logout());
      navigate("/", { replace: true });
    } catch (requestError) {
      toast.error(requestError instanceof Error ? requestError.message : String(requestError));
    }
  };

  return (
    <div className={styles.layout}>
      <Sidebar
        open={menuOpen}
        onNavigate={() => setMenuOpen(false)}
        isAdmin={user?.role === "Administrator"}
      />
      {menuOpen && <button className={styles.scrim} aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className={styles.main}>
        <Header
          title={title}
          description={description}
          user={user}
          onMenuClick={() => setMenuOpen(true)}
          onLogout={() => setLogoutConfirmOpen(true)}
        />
        <main className={styles.content}>
          <div className={styles.pageTransition} key={pathname}>
            <InvoiceDownloadProvider>
              <Outlet />
            </InvoiceDownloadProvider>
          </div>
        </main>
      </div>
      {logoutConfirmOpen && (
        <Modal
          title="Log out?"
          onClose={() => setLogoutConfirmOpen(false)}
          size="small"
          footer={(
            <div className={styles.logoutActions}>
              <Button variant="secondary" onClick={() => setLogoutConfirmOpen(false)}>Cancel</Button>
              <Button variant="danger" onClick={handleLogout}>Log out</Button>
            </div>
          )}
        >
          <p>Are you sure you want to log out of your billing workspace?</p>
        </Modal>
      )}
    </div>
  );
};

export default DashboardLayout;
