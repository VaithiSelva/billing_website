import Icon from "../../Icon/Icon";
import styles from "./list.module.css";

const ListActions = ({ actions }) => (
  <div className={styles.rowActions}>
    {actions.map(({ icon, label, tooltip = label, onClick, danger = false, disabled = false }) => (
      <button
        key={label}
        type="button"
        aria-label={label}
        title={tooltip}
        data-tooltip={tooltip}
        className={danger ? styles.dangerAction : ""}
        disabled={disabled}
        onClick={onClick}
      >
        <Icon name={icon} size={17} />
      </button>
    ))}
  </div>
);

export default ListActions;
