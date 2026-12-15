import Heading from "../../Heading/Heading";
import Text from "../../Text/Text";
import styles from "./list.module.css";

const ListHeader = ({ title, description, actions }) => (
  <header className={styles.header}>
    <div>
      <Heading>{title}</Heading>
      {description && <Text>{description}</Text>}
    </div>
    {actions && <div className={styles.headerActions}>{actions}</div>}
  </header>
);

export default ListHeader;
