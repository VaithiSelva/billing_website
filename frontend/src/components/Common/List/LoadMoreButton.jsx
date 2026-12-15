import Button from "../../Button/Button";
import Icon from "../../Icon/Icon";
import styles from "./list.module.css";

const LoadMoreButton = ({
  label = "Load more",
  loadingLabel = "Loading more…",
  loading = false,
  onClick,
  compact = false,
  onMouseDown,
}) => (
  <Button
    variant="secondary"
    className={`${styles.loadMoreButton} ${compact ? styles.loadMoreButtonCompact : ""}`}
    loading={loading}
    onClick={onClick}
    onMouseDown={onMouseDown}
  >
    <span>{loading ? loadingLabel : label}</span>
    <Icon name="chevron" size={16} className={styles.loadMoreIcon} />
  </Button>
);

export default LoadMoreButton;
