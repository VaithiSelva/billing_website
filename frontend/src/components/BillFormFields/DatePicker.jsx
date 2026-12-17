import { useEffect, useRef, useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import Icon from "../Icon/Icon";
import styles from "./datePicker.module.css";

const pad = (value) => String(value).padStart(2, "0");
const toDateValue = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const fromDateValue = (value) => {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const DatePicker = ({
  input,
  meta = {},
  label,
  required = false,
  value,
  onChange,
  placeholder = "Select date",
  hideLabel = false,
  clearable = true,
  disabled = false,
}) => {
  const fieldInput = input || {
    name: "date",
    value: value || "",
    onChange: onChange || (() => {}),
    onBlur: onChange || (() => {}),
  };
  const [open, setOpen] = useState(false);
  const [today] = useState(() => new Date());
  const rootRef = useRef(null);
  const selected = fromDateValue(fieldInput.value);
  const showError = meta.touched && meta.error;
  const displayValue = selected
    ? selected.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : placeholder;

  useEffect(() => {
    const close = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const selectDate = (date) => {
    const nextValue = toDateValue(date);
    fieldInput.onChange(nextValue);
    fieldInput.onBlur?.(nextValue);
    setOpen(false);
  };

  const clearDate = () => {
    fieldInput.onChange("");
    fieldInput.onBlur?.("");
    setOpen(false);
  };

  return (
    <div className={styles.field} ref={rootRef}>
      {label && !hideLabel && (
        <label className={styles.label} htmlFor={fieldInput.name}>
          {label}{required && <span>*</span>}
        </label>
      )}
      <button
        id={fieldInput.name}
        type="button"
        className={`${styles.trigger} ${showError ? styles.invalid : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => !disabled && setOpen((current) => !current)}
      >
        <span>{displayValue}</span>
        <Icon name="calendar" size={18} />
      </button>
      {open && !disabled && (
        <div className={styles.calendar} role="dialog" aria-label="Choose date">
          <Calendar
            value={selected}
            defaultActiveStartDate={selected || today}
            onChange={selectDate}
            maxDetail="month"
            next2Label={null}
            prev2Label={null}
          />
          {clearable && (
            <button type="button" className={styles.clearButton} onClick={clearDate} disabled={!fieldInput.value}>
              Clear date
            </button>
          )}
        </div>
      )}
      {showError && <span className={styles.error} role="alert">{meta.error}</span>}
    </div>
  );
};

export default DatePicker;
