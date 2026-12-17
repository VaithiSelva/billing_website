import { PRODUCTS } from "../../../constants/products";
import Dropdown from "../../../components/Common/Dropdown/Dropdown";
import styles from "./productSelect.module.css";

const ProductSelect = ({ input, meta = {}, label, disabled = false }) => {
  const error = meta.touched && meta.error;
  return (
    <div className={styles.field}>
      {label && <label className={styles.label} htmlFor={input.name}>{label}</label>}
      <Dropdown
        id={input.name}
        name={input.name}
        value={input.value || ""}
        onChange={(value) => input.onChange(value)}
        onBlur={() => input.onBlur(input.value)}
        className={styles.select}
        disabled={disabled}
        aria-label={label || "Select product"}
        aria-invalid={Boolean(error)}
      >
        <option value="" disabled>Select a product</option>
        {PRODUCTS.map((product) => (
          <option key={product.id} value={product.name}>{product.name}</option>
        ))}
      </Dropdown>
      {error && <span className={styles.error} role="alert">{error}</span>}
    </div>
  );
};

export default ProductSelect;
