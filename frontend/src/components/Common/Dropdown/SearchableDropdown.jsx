import { useId, useMemo, useState } from "react";
import Icon from "../../Icon/Icon";
import LoadMoreButton from "../List/LoadMoreButton";
import styles from "./dropdown.module.css";

const SearchableDropdown = ({
  options,
  value,
  onChange,
  onSearchChange,
  placeholder = "Search or select",
  ariaLabel,
  disabled = false,
  label,
  error,
  onBlur,
  loading = false,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  showIndicator = true,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputId = useId();
  const selected = options.find((option) => String(option.value) === String(value));
  const filteredOptions = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return term
      ? options.filter((option) => option.label.toLocaleLowerCase().includes(term))
      : options;
  }, [options, query]);

  const updateQuery = (event) => {
    const next = event.target.value;
    setQuery(next);
    onSearchChange?.(next);
    setOpen(true);
  };

  const selectOption = (option) => {
    onChange(option.value);
    setQuery("");
    onSearchChange?.("");
    setOpen(false);
    onBlur?.(option.value);
  };

  const loadMoreOnScroll = (event) => {
    const list = event.currentTarget;
    if (hasMore && !loadingMore && list.scrollHeight - list.scrollTop - list.clientHeight < 24) {
      onLoadMore?.();
    }
  };

  return (
    <div className={styles.searchable}>
      {label && <label className={styles.label} htmlFor={inputId}>{label}</label>}
      <div className={styles.controlWrap}>
        <input
          id={inputId}
          className={`${styles.control} ${showIndicator ? styles.controlWithIndicator : ""}`}
          type="search"
          value={open ? query : selected?.label || ""}
          placeholder={placeholder}
          aria-label={ariaLabel || label || placeholder}
          aria-expanded={open}
          aria-controls={`${inputId}-options`}
          aria-autocomplete="list"
          disabled={disabled}
          onFocus={() => setOpen(true)}
          onChange={updateQuery}
          onBlur={() => window.setTimeout(() => {
            setOpen(false);
            onBlur?.(value);
          }, 120)}
        />
        {showIndicator && (
          <Icon
            name="chevron"
            size={16}
            className={`${styles.indicator} ${open ? styles.indicatorOpen : ""}`}
          />
        )}
      </div>
      {open && !disabled && (
        <ul
          className={styles.options}
          id={`${inputId}-options`}
          role="listbox"
          aria-busy={loading || loadingMore}
          onScroll={loadMoreOnScroll}
        >
          {filteredOptions.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                role="option"
                aria-selected={String(option.value) === String(value)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectOption(option)}
              >
                {option.label}
              </button>
            </li>
          ))}
          {loading && !filteredOptions.length && <li className={styles.noOptions}>Loading customers…</li>}
          {!loading && !filteredOptions.length && <li className={styles.noOptions}>No matches found</li>}
          {hasMore && (
            <li className={styles.loadMore} role="presentation">
              <LoadMoreButton
                compact
                label="Load more customers"
                loadingLabel="Loading more customers…"
                loading={loadingMore}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onLoadMore?.()}
              />
            </li>
          )}
        </ul>
      )}
      {error && <span className={styles.error} role="alert">{error}</span>}
    </div>
  );
};

export default SearchableDropdown;
