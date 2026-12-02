import { createElement } from "react";
import styles from "./style.module.css";

const Text = ({ as = "p", className = "", children, ...props }) =>
  createElement(as, { ...props, className: `${styles.text} ${className}`.trim() }, children);

export default Text;
