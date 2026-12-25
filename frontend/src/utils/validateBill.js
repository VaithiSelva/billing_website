const validateBill = (values) => {
  const errors = {};
  if (!values.customerName?.trim()) errors.customerName = "Customer name is required.";
  if (!values.date) errors.date = "Bill date is required.";
  if (!values.products?.length) errors.products = { _error: "Add at least one product." };
  if (
    values.previousPending !== "" &&
    values.previousPending != null &&
    (!Number.isFinite(Number(values.previousPending)) || Number(values.previousPending) < 0)
  ) {
    errors.previousPending = "Enter a valid non-negative amount.";
  }
  if (
    values.transportCharge !== "" &&
    values.transportCharge != null &&
    (!Number.isFinite(Number(values.transportCharge)) || Number(values.transportCharge) < 0)
  ) {
    errors.transportCharge = "Enter a valid transport charge.";
  }

  values.products?.forEach((product, index) => {
    const productId = Number(product?.productId);
    const historicalProduct = product?.productId === "historical"
      && Boolean(product?.productName?.trim());
    if (!historicalProduct && (!Number.isSafeInteger(productId) || productId <= 0)) {
      errors.products = errors.products || [];
      errors.products[index] = errors.products[index] || {};
      errors.products[index].productId = "Select a valid product.";
    }
    if (!(Number(product?.quantity) > 0)) {
      if (product?.bags == null && product?.quantity != null) {
        errors.products = errors.products || [];
        errors.products[index] = errors.products[index] || {};
        errors.products[index].quantity = "Enter a quantity above zero.";
      }
    }
    if (!Number.isFinite(Number(product?.weight)) || !(Number(product?.weight) > 0)) {
      errors.products = errors.products || [];
      errors.products[index] = errors.products[index] || {};
      errors.products[index].weight = "Enter a weight above zero.";
    }
    if (!Number.isFinite(Number(product?.bags ?? product?.quantity))
      || !(Number(product?.bags ?? product?.quantity) > 0)) {
      errors.products = errors.products || [];
      errors.products[index] = errors.products[index] || {};
      errors.products[index].bags = "Enter a bag count above zero.";
    }
    if (
      product?.price === "" ||
      product?.price == null ||
      !Number.isFinite(Number(product.price)) ||
      Number(product.price) < 0
    ) {
      errors.products = errors.products || [];
      errors.products[index] = errors.products[index] || {};
      errors.products[index].price = "Enter a valid price.";
    }
  });

  return errors;
};

export default validateBill;
