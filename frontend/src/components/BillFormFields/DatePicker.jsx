import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../Icon/Icon";
import styles from "./datePicker.module.css";

const pad = (value) => String(value).padStart(2, "0");
const toDateValue = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const fromDateValue = (value) => {
  if (!value) return new Date();
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const DatePicker = ({ input, meta = {}, label, required = false, value, onChange, placeholder = "Select bill date", hideLabel = false }) => {
  const fieldInput = input || {
    name: "date",
    value: value || "",
    onChange: onChange || (() => {}),
    onBlur: onChange || (() => {}),
  };
  const selected = fieldInput.value ? fromDateValue(fieldInput.value) : null;
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(selected || fromDateValue("2026-12-02"));
  const rootRef = useRef(null);
  const showError = meta.touched && meta.error;

  useEffect(() => {
    const close = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const days = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const first = new Date(year, month, 1);
    const gridStart = new Date(year, month, 1 - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      return date;
    });
  }, [viewDate]);

  const monthName = viewDate.toLocaleDateString("en-US", { month: "long" });
  const selectedValue = selected ? toDateValue(selected) : "";
  const displayValue = selected
    ? selected.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : placeholder;

  const selectDate = (date) => {
    const nextValue = toDateValue(date);
    fieldInput.onChange(nextValue);
    fieldInput.onBlur?.(nextValue);
    setOpen(false);
  };

  const changeMonth = (amount) => {
    setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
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
        onClick={() => setOpen((current) => !current)}
      >
        <span>{displayValue}</span>
        <Icon name="calendar" size={18} />
      </button>

      {open && (
        <div className={styles.calendar} role="dialog" aria-label="Choose bill date">
          <div className={styles.calendarHeader}>
            <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}>‹</button>
            <div>
              <strong>{monthName}</strong>
              <select
                aria-label="Select year"
                value={viewDate.getFullYear()}
                onChange={(event) => setViewDate(new Date(Number(event.target.value), viewDate.getMonth(), 1))}
              >
                {Array.from({ length: 21 }, (_, index) => viewDate.getFullYear() - 10 + index).map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <button type="button" aria-label="Next month" onClick={() => changeMonth(1)}>›</button>
          </div>
          <div className={styles.weekdays}>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className={styles.days}>
            {days.map((date) => {
              const value = toDateValue(date);
              const outside = date.getMonth() !== viewDate.getMonth();
              return (
                <button
                  key={value}
                  type="button"
                  className={`${outside ? styles.outside : ""} ${value === selectedValue ? styles.selected : ""}`}
                  onClick={() => selectDate(date)}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
          <div className={styles.calendarActions}>
            <button
              type="button"
              className={styles.clearButton}
              disabled={!fieldInput.value}
              onClick={() => {
                fieldInput.onChange("");
                fieldInput.onBlur?.("");
                setOpen(false);
              }}
            >
              Clear date
            </button>
          </div>
        </div>
      )}
      {showError && <span className={styles.error} role="alert">{meta.error}</span>}
    </div>
  );
};

export default DatePicker;
