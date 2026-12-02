import styles from "./style.module.css";

const Button = ({
  children,
  variant = "primary",
  size = "medium",
  type = "button",
  disabled = false,
  loading = false,
  className = "",
  ...props
}) => (
  <button
    className={`${styles.button} ${styles[variant]} ${styles[size]} ${className}`}
    type={type}
    disabled={disabled || loading}
    {...props}
  >
    {loading && <span className={styles.spinner} aria-hidden="true" />}
    {children}
  </button>
);

export default Button;
