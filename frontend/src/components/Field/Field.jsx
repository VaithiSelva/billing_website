import { useState } from "react";
import Icon from "../Icon/Icon";
import styles from "./style.module.css";

const Field = ({
  input,
  meta = {},
  name,
  value,
  onChange,
  label,
  type = "text",
  placeholder,
  hint,
  required = false,
  min,
  max,
  step,
  autoComplete,
  readOnly = false,
  disabled = false,
  hideError = false,
  inputMode,
}) => {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const resolvedInput = input || { name, value, onChange };
  const resolvedName = resolvedInput.name || name;
  const showError = !hideError && meta.touched && meta.error;
  const inputType = type === "password" && passwordVisible ? "text" : type;

  return (
    <div className={styles.field}>
      {label && (
        <label className={styles.label} htmlFor={resolvedName}>
          {label}
          {required && <span className={styles.required}>*</span>}
        </label>
      )}
      <div className={styles.inputWrap}>
        <input
          {...resolvedInput}
          id={resolvedName}
          aria-invalid={Boolean(showError)}
          aria-describedby={showError ? `${input.name}-error` : undefined}
          className={`${styles.input} ${showError ? styles.invalid : ""} ${type === "password" ? styles.passwordInput : ""}`}
          type={inputType}
          placeholder={placeholder}
          required={required}
          min={min}
          max={max}
          step={step}
          autoComplete={autoComplete}
          readOnly={readOnly}
          disabled={disabled}
          inputMode={inputMode}
        />
        {type === "password" && (
          <button
            className={styles.visibilityButton}
            type="button"
            aria-label={passwordVisible ? "Hide password" : "Show password"}
            onClick={() => setPasswordVisible((visible) => !visible)}
          >
            <Icon name={passwordVisible ? "eyeOff" : "eye"} size={18} />
          </button>
        )}
      </div>
      {showError && (
        <span className={styles.error} id={`${input.name}-error`} role="alert">
          {meta.error}
        </span>
      )}
      {hint && !showError && <span className={styles.hint}>{hint}</span>}
    </div>
  );
};

export default Field;
