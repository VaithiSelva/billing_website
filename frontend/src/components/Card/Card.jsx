import styles from "./style.module.css";

const Card = ({ children, className = "", ...props }) => (
  <section className={`${styles.card} ${className}`} {...props}>
    {children}
  </section>
);

export default Card;
