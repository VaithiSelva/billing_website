import Icon from "../../Icon/Icon";
import styles from "./list.module.css";

const ListActions = ({ actions }) => (
  <div className={styles.rowActions}>
    {actions.map(({ icon, label, tooltip = label, onClick, danger = false, disabled = false, loading = false }) => (
      <button
        key={label}
        type="button"
        aria-label={label}
        data-tooltip={tooltip}
        className={danger ? styles.dangerAction : ""}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        onClick={onClick}
      >
        {loading ? <span className={styles.rowActionSpinner} aria-hidden="true" /> : <Icon name={icon} size={17} />}
      </button>
    ))}
  </div>
);

export default ListActions;
