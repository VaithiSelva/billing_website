import { useEffect } from "react";
import Icon from "../Icon/Icon";
import styles from "./style.module.css";

const Toast = ({ message, variant = "success", onClose, duration = 5000 }) => {
  useEffect(() => {
    if (!message || !onClose) return undefined;
    const timer = window.setTimeout(onClose, duration);
    return () => window.clearTimeout(timer);
  }, [duration, message, onClose]);

  if (!message) return null;

  return (
    <div className={`${styles.toast} ${styles[variant]}`} role={variant === "error" ? "alert" : "status"}>
      <Icon name={variant === "error" ? "close" : "check"} size={18} />
      <span>{message}</span>
      {onClose && (
        <button type="button" aria-label="Dismiss notification" onClick={onClose}>
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
};

export default Toast;
