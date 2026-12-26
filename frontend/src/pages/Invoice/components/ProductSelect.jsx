import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import Dropdown from "../../../components/Common/Dropdown/Dropdown";
import { fetchAvailableProducts } from "../../../redux/productsSlice";
import styles from "./productSelect.module.css";

const ProductSelect = ({
  input,
  meta = {},
  label,
  disabled = false,
  historicalProductName = "",
}) => {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.products.available);
  const loading = useSelector((state) => state.products.status === "idle" || state.products.status === "loading");
  const loadError = useSelector((state) => state.products.status === "failed" ? state.products.error : "");

  useEffect(() => {
    dispatch(fetchAvailableProducts());
  }, [dispatch]);

  return (
    <div className={styles.field}>
      {label && <label className={styles.label} htmlFor={input.name}>{label}</label>}
      <Dropdown
        id={input.name}
        name={input.name}
        value={input.value || ""}
        onChange={(productId) => input.onChange(productId)}
        onBlur={() => input.onBlur(input.value)}
        className={styles.select}
        disabled={disabled || loading || Boolean(loadError)}
        aria-label={label || "Select product"}
        aria-invalid={Boolean(loadError || (meta.touched && meta.error))}
      >
        <option value="" disabled>{loading ? "Loading products..." : "Select a product"}</option>
        {input.value === "historical" && historicalProductName && (
          <option value="historical" disabled>{historicalProductName} (not active)</option>
        )}
        {products.map((product) => (
          <option key={product.id} value={product.id}>{product.name}</option>
        ))}
      </Dropdown>
      {loadError
        ? <span className={styles.error} role="alert">{loadError}</span>
        : meta.touched && meta.error && <span className={styles.error} role="alert">{meta.error}</span>}
    </div>
  );
};

export default ProductSelect;
