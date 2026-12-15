import { PRODUCTS } from "../../../constants/products";
import SearchableDropdown from "../../../components/Common/Dropdown/SearchableDropdown";

const ProductSelect = ({ input, meta = {}, label }) => (
  <SearchableDropdown
    label={label}
    options={PRODUCTS.map((product) => ({ value: product.name, label: product.name }))}
    value={input.value}
    onChange={input.onChange}
    onBlur={input.onBlur}
    placeholder="Search products"
    error={meta.touched ? meta.error : ""}
  />
);

export default ProductSelect;
