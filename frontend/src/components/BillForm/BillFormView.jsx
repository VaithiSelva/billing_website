import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { formValueSelector, initialize, touch } from "redux-form";
import BillFormFields from "../BillFormFields/BillFormFields";
import Card from "../Card/Card";
import Toast from "../Toast/Toast";
import CustomerSelector from "../../pages/Invoice/components/CustomerSelector";
import { formatCurrency } from "../../utils/format";
import styles from "./style.module.css";

const BillFormView = ({
  formName,
  handleSubmit,
  onSubmit,
  onCancel,
  submitting,
  error,
  isEditing = false,
  initialValues,
}) => {
  const dispatch = useDispatch();
  useEffect(() => {
    if (initialValues) dispatch(initialize(formName, initialValues, true));
  }, [dispatch, formName, initialValues]);
  const selectForm = formValueSelector(formName);
  const values = useSelector((state) => ({
    customerName: selectForm(state, "customerName") || "",
    customerAddress: selectForm(state, "customerAddress") || "",
    customerPhone: selectForm(state, "customerPhone") || "",
    date: selectForm(state, "date") || "",
    previousPending: selectForm(state, "previousPending") || 0,
    transportCharge: selectForm(state, "transportCharge") || 0,
  }));
  const products = useSelector((state) => selectForm(state, "products") || []);
  const [activeStep, setActiveStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState({
    customer: isEditing,
    products: isEditing,
  });
  const subtotal = products.reduce(
    (sum, product) => sum + (Number(product?.price) || 0)
      * (Number(product?.weight) || 0),
    0,
  );
  const tax = Number(useSelector((state) => selectForm(state, "tax"))) || 0;
  const discount = Number(useSelector((state) => selectForm(state, "discount"))) || 0;
  const currentBillAmount = subtotal + tax - discount;
  const previousPending = Number(values.previousPending) || 0;
  const transportCharge = Number(values.transportCharge) || 0;

  const onOpen = (step) => {
    if (step === 0) setActiveStep(0);
    if (step === 1 && completedSteps.customer) setActiveStep(1);
    if (step === 2 && completedSteps.customer && completedSteps.products) setActiveStep(2);
  };

  const validateCustomer = () => {
    dispatch(touch(formName, "customerName", "customerAddress", "customerPhone", "date"));
    if (!values.customerName.trim() || !values.customerAddress.trim()
      || !values.customerPhone.trim() || !values.date) return false;
    setCompletedSteps((current) => ({ ...current, customer: true }));
    setActiveStep(1);
    return true;
  };

  const validateProducts = () => {
    const invalidProducts = !products.length || products.some((product) => (
      !product?.productName?.trim()
      || !Number.isFinite(Number(product?.price))
      || Number(product?.price) < 0
      || !Number.isFinite(Number(product?.weight))
      || Number(product?.weight) <= 0
      || !Number.isFinite(Number(product?.bags))
      || Number(product?.bags) <= 0
    ));
    dispatch(touch(formName, ...(products.map((_, index) => [
      `products[${index}].productName`,
      `products[${index}].price`,
      `products[${index}].weight`,
      `products[${index}].bags`,
    ]).flat())));
    if (invalidProducts) return false;
    setCompletedSteps((current) => ({ ...current, products: true }));
    setActiveStep(2);
    return true;
  };

  const submitFinal = () => {
    dispatch(touch(
      formName,
      "previousPending",
      "transportCharge",
    ));
    if (Number(values.previousPending) < 0 || Number(values.transportCharge) < 0) return;
    handleSubmit(onSubmit)();
  };

  const formContent = (
    <>
      {error && <Toast message={error} variant="error" />}
      <BillFormFields
        activeStep={activeStep}
        completedSteps={completedSteps}
        loading={submitting}
        onCancel={onCancel}
        onOpen={onOpen}
        onBack={() => setActiveStep((current) => Math.max(0, current - 1))}
        onCustomerNext={validateCustomer}
        onProductNext={validateProducts}
        onFinal={submitFinal}
        customerSelector={<CustomerSelector formName={formName} />}
      />
      <div className={styles.totals}>
        <span>Current bill amount</span><strong>{formatCurrency(currentBillAmount)}</strong>
        <span>Previous pending</span><strong>{formatCurrency(previousPending)}</strong>
        <span>Transport charge</span><strong>{formatCurrency(transportCharge)}</strong>
        <span className={styles.grandLabel}>Total amount payable</span>
        <strong className={styles.grandTotal}>
          {formatCurrency(currentBillAmount + previousPending + transportCharge)}
        </strong>
      </div>
    </>
  );

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {isEditing ? <Card>{formContent}</Card> : formContent}
    </form>
  );
};

export default BillFormView;
