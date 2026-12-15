import Button from "../../Button/Button";
import Icon from "../../Icon/Icon";
import styles from "./list.module.css";

const SearchForm = ({
  children,
  filter,
  onSubmit,
  onClear,
  searchLabel = "Search",
  clearLabel = "Clear",
}) => (
  <form
    className={`${styles.searchForm} ${filter ? styles.withFilter : ""}`}
    onSubmit={onSubmit}
  >
    {filter && <div className={styles.searchFilter}>{filter}</div>}
    <div className={styles.searchControl}>
      {children}
      <div className={styles.searchActions}>
        <Button type="submit" className={styles.searchButton} aria-label={searchLabel}>
          <Icon name="search" size={16} /><span>{searchLabel}</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          className={styles.clearButton}
          aria-label={clearLabel}
          onClick={onClear}
        >
          {clearLabel}
        </Button>
      </div>
    </div>
  </form>
);

export default SearchForm;
