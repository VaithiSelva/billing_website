import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { formValueSelector, getFormSyncErrors, initialize, touch } from "redux-form";
import { toast } from "react-toastify";
import BillFormFields from "../BillFormFields/BillFormFields";
import Card from "../Card/Card";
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
  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);
  const selectForm = formValueSelector(formName);
  const customerError = useSelector((state) => getFormSyncErrors(formName)(state)?.customerName);
  const values = useSelector((state) => ({
    previousPending: selectForm(state, "previousPending") || 0,
    transportCharge: selectForm(state, "transportCharge") || 0,
  }));
  const products = useSelector((state) => selectForm(state, "products") || []);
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

  const submitFinal = () => {
    dispatch(touch(
      formName,
      "customerName",
      "customerAddress",
      "customerPhone",
      "date",
      "previousPending",
      "transportCharge",
      ...products.flatMap((_, index) => [
        `products[${index}].productId`,
        `products[${index}].price`,
        `products[${index}].weight`,
        `products[${index}].bags`,
      ]),
    ));
    if (Number(values.previousPending) < 0 || Number(values.transportCharge) < 0) return;
    handleSubmit(onSubmit)();
  };

  const formContent = (
    <>
      <BillFormFields
        loading={submitting}
        onCancel={onCancel}
        onFinal={submitFinal}
        customerSelector={<CustomerSelector formName={formName} />}
        customerError={customerError}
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
