import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "../Icon/Icon";
import styles from "./style.module.css";

const Toast = ({ message, variant = "success", onClose, duration = 5000 }) => {
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(null);
  const exitTimer = useRef(null);
  const leavingRef = useRef(false);
  const close = useCallback(() => {
    if (!onClose || leavingRef.current) return;
    leavingRef.current = true;
    window.clearTimeout(timer.current);
    setLeaving(true);
    exitTimer.current = window.setTimeout(onClose, 160);
  }, [onClose]);

  useEffect(() => {
    if (!message || !onClose) return undefined;
    timer.current = window.setTimeout(close, duration);
    return () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(exitTimer.current);
    };
  }, [close, duration, message, onClose]);

  if (!message) return null;

  return (
    <div className={`${styles.toast} ${styles[variant]} ${leaving ? styles.leaving : ""}`} role={variant === "error" ? "alert" : "status"}>
      <Icon name={variant === "error" ? "close" : "check"} size={18} />
      <span>{message}</span>
      {onClose && (
        <button type="button" aria-label="Dismiss notification" onClick={close}>
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
};

export default Toast;
