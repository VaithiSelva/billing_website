import styles from "./dropdown.module.css";

const Dropdown = ({ className = "", children, ...props }) => (
  <select className={`${styles.dropdown} ${className}`} {...props}>
    {children}
  </select>
);

export default Dropdown;
