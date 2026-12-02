import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../../redux/authSlice";
import Sidebar from "../Sidebar/Sidebar";
import Header from "../Header/Header";
import styles from "./style.module.css";

const pageDetails = {
  "/dashboard": ["Overview", "A clear view of your billing activity."],
  "/dashboard/create-bill": ["Create bill", "Create and save a customer invoice."],
  "/dashboard/bills": ["All bills", "Search, review, and manage your invoices."],
  "/dashboard/downloads": ["Download bills", "Export individual invoices or your full register."],
  "/dashboard/delete-bills": ["Delete bills", "Review and manage your billing records."],
};

const DashboardLayout = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [title, description] = pageDetails[pathname] || pageDetails["/dashboard"];

  const handleLogout = () => {
    dispatch(logout());
    navigate("/", { replace: true });
  };

  return (
    <div className={styles.layout}>
      <Sidebar
        open={menuOpen}
        onNavigate={() => setMenuOpen(false)}
        onLogout={handleLogout}
      />
      {menuOpen && <button className={styles.scrim} aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className={styles.main}>
        <Header title={title} description={description} user={user} onMenuClick={() => setMenuOpen(true)} />
        <main className={styles.content}><Outlet /></main>
      </div>
    </div>
  );
};

export default DashboardLayout;
