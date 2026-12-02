import { createElement } from "react";
import styles from "./style.module.css";

const Heading = ({ as = "h2", className = "", children, ...props }) =>
  createElement(as, { ...props, className: `${styles.heading} ${className}`.trim() }, children);

export default Heading;
