import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Heading from "../Heading/Heading";
import Icon from "../Icon/Icon";
import styles from "./style.module.css";

const Modal = ({ title, onClose, children, footer, size = "medium" }) => {
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(null);
  const closingRef = useRef(false);
  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    closeTimer.current = window.setTimeout(onClose, 150);
  }, [onClose]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(closeTimer.current);
    };
  }, [onClose, requestClose]);

  return createPortal(
    <div
      className={styles.backdrop}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section
        className={`${styles.modal} ${styles[size]} ${closing ? styles.closing : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <header className={styles.header}>
          <Heading id="modal-title">{title}</Heading>
          <button className={styles.close} type="button" aria-label="Close dialog" onClick={requestClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className={styles.content}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
};

export default Modal;
