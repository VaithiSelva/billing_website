import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import Icon from "../Icon/Icon";
import Heading from "../Heading/Heading";
import Text from "../Text/Text";
import styles from "./style.module.css";

const getInitials = (name = "") => name.trim().split(/\s+/).slice(0, 2)
  .map((part) => part[0])
  .join("")
  .toUpperCase() || "U";

const Header = ({ title, description, user, onMenuClick, onLogout }) => {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const accountButtonRef = useRef(null);
  const displayName = user?.name || "Signed-in user";

  useEffect(() => {
    if (!accountMenuOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) setAccountMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
        accountButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

  const closeAccountMenu = () => setAccountMenuOpen(false);

  return (
    <header className={styles.header}>
      <div className={styles.pageTitle}>
        <button className={styles.menuButton} type="button" aria-label="Open navigation menu" onClick={onMenuClick}>
          <Icon name="menu" />
        </button>
        <div>
          <Heading as="h1">{title}</Heading>
          <Text>{description}</Text>
        </div>
      </div>

      <div className={styles.accountMenu} ref={accountMenuRef}>
        <button
          ref={accountButtonRef}
          className={`${styles.accountButton} ${accountMenuOpen ? styles.accountButtonOpen : ""}`}
          type="button"
          aria-label={`Account menu for ${displayName}`}
          aria-expanded={accountMenuOpen}
          onClick={() => setAccountMenuOpen((open) => !open)}
        >
          <span className={styles.avatar}>{getInitials(displayName)}</span>
          <span className={styles.userText}>
            <strong>{displayName}</strong>
            <small>{user?.role || "User"}</small>
          </span>
          <Icon name="chevron" size={16} className={styles.accountChevron} />
        </button>

        {accountMenuOpen && (
          <nav className={styles.accountPopover} aria-label="Account links">
            <div className={styles.menuIdentity}>
              <span className={styles.menuAvatar}>{getInitials(displayName)}</span>
              <span className={styles.menuIdentityText}>
                <strong>{displayName}</strong>
                <small>{user?.email || "Signed-in account"}</small>
              </span>
            </div>
            <div className={styles.menuDivider} />
            <NavLink
              to="/dashboard/daily-limit"
              onClick={closeAccountMenu}
              className={({ isActive }) => `${styles.menuLink} ${isActive ? styles.menuLinkActive : ""}`}
            >
              <Icon name="clock" size={17} /> Daily limit
            </NavLink>
            <NavLink
              to="/dashboard/profile"
              onClick={closeAccountMenu}
              className={({ isActive }) => `${styles.menuLink} ${isActive ? styles.menuLinkActive : ""}`}
            >
              <Icon name="lock" size={17} /> Profile &amp; security
            </NavLink>
            <NavLink
              to="/dashboard/change-password"
              onClick={closeAccountMenu}
              className={styles.menuLink}
            >
              <Icon name="key" size={17} /> Change password
            </NavLink>
            <div className={styles.menuDivider} />
            <button
              className={`${styles.menuLink} ${styles.menuLogout}`}
              type="button"
              onClick={() => {
                closeAccountMenu();
                onLogout();
              }}
            >
              <Icon name="logout" size={17} /> Log out
            </button>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
