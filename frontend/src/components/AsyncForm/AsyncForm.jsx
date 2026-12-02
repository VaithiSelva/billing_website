import { reduxForm, SubmissionError } from "redux-form";
import { submitRequest } from "../../services/api";
import styles from "./style.module.css";

const validate = (values) => {
  const errors = {};
  if (!values.email) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!values.password) errors.password = "Password is required.";
  return errors;
};

const AsyncFormView = ({
  url,
  onSuccess,
  handleSubmit,
  submitting,
  error,
  children,
}) => {
  const submit = async (values) => {
    try {
      const result = await submitRequest(url, values);
      onSuccess?.(result);
      return result;
    } catch (requestError) {
      throw new SubmissionError({
        _error: requestError instanceof Error ? requestError.message : String(requestError),
      });
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
      {children({ loading: submitting })}
      {error && <div className={styles.error} role="alert">{error}</div>}
    </form>
  );
};

const AsyncForm = reduxForm({
  form: "login",
  validate,
})(AsyncFormView);

export default AsyncForm;
