import { useEffect, useState } from "react";
import Dropdown from "../../../components/Common/Dropdown/Dropdown";
import { fetchProductsRequest } from "../../../services/api";
import styles from "./productSelect.module.css";

const ProductSelect = ({
  input,
  meta = {},
  label,
  disabled = false,
  historicalProductName = "",
}) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    fetchProductsRequest()
      .then((result) => active && setProducts(result))
      .catch((requestError) => active && setLoadError(
        requestError instanceof Error ? requestError.message : String(requestError),
      ))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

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
