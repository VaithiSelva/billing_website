import Icon from "../Icon/Icon";
import Heading from "../Heading/Heading";
import Text from "../Text/Text";
import styles from "./style.module.css";

const Header = ({ title, description, user, onMenuClick }) => (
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
    <div className={styles.user}>
      <span className={styles.avatar}>{user?.name?.slice(0, 1) || "A"}</span>
      <span className={styles.userText}><strong>{user?.name || "Admin User"}</strong><small>Administrator</small></span>
    </div>
  </header>
);

export default Header;
