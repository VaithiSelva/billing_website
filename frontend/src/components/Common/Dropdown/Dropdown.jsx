import { Children, useEffect, useId, useRef, useState } from "react";
import Icon from "../../Icon/Icon";
import styles from "./dropdown.module.css";

const Dropdown = ({
  className = "",
  children,
  value,
  onChange,
  disabled = false,
  id,
  ...props
}) => {
  const generatedId = useId();
  const triggerId = id || generatedId;
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const options = Children.toArray(children)
    .filter((child) => child?.type === "option")
    .map((child) => ({
      value: child.props.value ?? child.props.children,
      label: child.props.children,
      disabled: child.props.disabled,
    }));
  const selectedIndex = options.findIndex((option) => String(option.value) === String(value));
  const selectedOption = options[selectedIndex];
  const enabledIndexes = options.reduce(
    (indexes, option, index) => option.disabled ? indexes : [...indexes, index],
    [],
  );

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.focus({ preventScroll: true });
  }, [activeIndex, open]);

  const openMenu = () => {
    const initialIndex = selectedIndex >= 0 && !options[selectedIndex].disabled
      ? selectedIndex
      : enabledIndexes[0] ?? 0;
    setActiveIndex(initialIndex);
    setOpen(true);
  };

  const selectOption = (option) => {
    if (option.disabled) return;
    onChange?.(option.value);
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const moveActiveOption = (direction) => {
    if (!enabledIndexes.length) return;
    const position = enabledIndexes.indexOf(activeIndex);
    const nextPosition = (position + direction + enabledIndexes.length) % enabledIndexes.length;
    setActiveIndex(enabledIndexes[nextPosition]);
  };

  const handleOptionKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveActiveOption(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActiveIndex(event.key === "Home" ? enabledIndexes[0] : enabledIndexes.at(-1));
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus({ preventScroll: true });
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className={styles.dropdownWrap} ref={rootRef}>
      <button
        {...props}
        ref={triggerRef}
        id={triggerId}
        type="button"
        className={`${styles.dropdown} ${className}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${triggerId}-options`}
        onClick={() => open ? setOpen(false) : openMenu()}
        onKeyDown={(event) => {
          if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
            event.preventDefault();
            openMenu();
          }
        }}
      >
        <span className={styles.dropdownValue}>{selectedOption?.label || "Select an option"}</span>
        <Icon
          name="chevron"
          size={16}
          className={`${styles.dropdownIndicator} ${open ? styles.dropdownIndicatorOpen : ""}`}
        />
      </button>
      {open && !disabled && (
        <div
          className={styles.selectOptions}
          id={`${triggerId}-options`}
          role="listbox"
          aria-label={props["aria-label"]}
          onKeyDown={handleOptionKeyDown}
        >
          {options.map((option, index) => (
            <button
              key={`${option.value}-${index}`}
              ref={(element) => { optionRefs.current[index] = element; }}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={String(option.value) === String(value)}
              className={styles.selectOption}
              disabled={option.disabled}
              onClick={() => selectOption(option)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dropdown;
