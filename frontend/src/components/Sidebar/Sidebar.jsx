import { NavLink } from "react-router-dom";
import Icon from "../Icon/Icon";
import Text from "../Text/Text";
import styles from "./style.module.css";

const workspaceNavigation = [
  { label: "Dashboard", to: "/dashboard", icon: "dashboard", end: true },
  { label: "Create bill", to: "/dashboard/create-bill", icon: "plus" },
  { label: "View all bills", to: "/dashboard/bills", icon: "receipt" },
  { label: "Customers", to: "/dashboard/customers", icon: "users" },
  { label: "Products", to: "/dashboard/products", icon: "receipt" },
  { label: "Today sales", to: "/dashboard/reports/today", icon: "trend" },
];

const administrationNavigation = [
  { label: "Users", to: "/dashboard/users", icon: "users" },
];

const settingsNavigation = [
  { label: "Daily limit", to: "/dashboard/daily-limit", icon: "clock" },
  { label: "Profile & security", to: "/dashboard/profile", icon: "lock" },
];

const NavigationGroup = ({ label, items, onNavigate }) => (
  <div className={styles.navigationGroup}>
    <div className={styles.sectionLabel}>{label}</div>
    {items.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ""}`}
      >
        <Icon name={item.icon} size={19} />
        <span>{item.label}</span>
        {item.label === "View all bills" && <span className={styles.linkArrow}><Icon name="chevron" size={15} /></span>}
      </NavLink>
    ))}
  </div>
);

const Sidebar = ({ open, onNavigate, onLogout, isAdmin }) => (
  <aside className={`${styles.sidebar} ${open ? styles.open : ""}`}>
    <div className={styles.brand}>
      <span className={styles.logo}>
        <img src={`${import.meta.env.BASE_URL}skr-vegetables-white-logo.png`} alt="SKR Vegetables" />
      </span>
      <span className={styles.brandText}>SKR Vegetables<span>Billing workspace</span></span>
    </div>

    <nav className={styles.navigation} aria-label="Main navigation">
      <NavigationGroup label="WORKSPACE" items={workspaceNavigation} onNavigate={onNavigate} />
      {isAdmin && <NavigationGroup label="ADMINISTRATION" items={administrationNavigation} onNavigate={onNavigate} />}
      <NavigationGroup label="SETTINGS" items={settingsNavigation} onNavigate={onNavigate} />
    </nav>

    <div className={styles.bottom}>
      <div className={styles.helpCard}>
        <span className={styles.helpIcon}><Icon name="sparkle" size={17} /></span>
        <strong>Need a hand?</strong>
        <Text>Your billing overview is always one click away.</Text>
      </div>
      <button className={styles.logout} type="button" onClick={onLogout}>
        <Icon name="logout" size={18} />
        <span>Log out</span>
      </button>
      <span className={styles.version}>SKR VEGETABLES · BILLING</span>
    </div>
  </aside>
);

export default Sidebar;
