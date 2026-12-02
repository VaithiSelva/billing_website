import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { formValueSelector, initialize, reduxForm } from "redux-form";
import BillFormFields from "../../components/BillFormFields/BillFormFields";
import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import Heading from "../../components/Heading/Heading";
import Icon from "../../components/Icon/Icon";
import InvoicePreview from "../../components/InvoicePreview/InvoicePreview";
import Text from "../../components/Text/Text";
import { createBill } from "../../redux/billSlice";
import { formatCurrency } from "../../utils/format";
import { downloadInvoicePdf } from "../../utils/invoicePdf";
import validateBill from "../../utils/validateBill";
import styles from "./style.module.css";

const selectBillForm = formValueSelector("createBill");
const emptyProducts = [];
const initialBillValues = {
  date: new Date().toISOString().slice(0, 10),
  previousPending: 0,
  transportCharge: 0,
  products: [{ productName: "", weight: 1, bags: 1, price: "" }],
};

const CreateBillFormView = ({ handleSubmit, reset, invalid, onGenerated, submitting }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const products = useSelector((state) => selectBillForm(state, "products") || emptyProducts);
  const currentBillAmount = products.reduce(
    (sum, product) => sum + (Number(product?.price) || 0) * (Number(product?.weight) || 0) * (Number(product?.bags) || 0),
    0,
  );
  const previousPending = useSelector((state) => Number(selectBillForm(state, "previousPending")) || 0);
  const transportCharge = useSelector((state) => Number(selectBillForm(state, "transportCharge")) || 0);

  const onSubmit = async (values) => {
    const currentAmount = values.products.reduce(
      (sum, product) => sum + Number(product.price) * Number(product.weight) * Number(product.bags),
      0,
    );
    const bill = {
      customerName: values.customerName.trim(),
      customerAddress: values.customerAddress.trim(),
      customerPhone: values.customerPhone.trim(),
      date: values.date,
      products: values.products.map((product) => {
        const weight = Number(product.weight);
        const bags = Number(product.bags);
        const rate = Number(product.price);
        return {
          productName: product.productName.trim(),
          price: rate,
          rate,
          weight,
          bags,
          amount: rate * weight * bags,
        };
      }),
      previousPending: Number(values.previousPending) || 0,
      transportCharge: Number(values.transportCharge) || 0,
      currentBillAmount: currentAmount,
      totalPayable: (Number(values.previousPending) || 0)
        + (Number(values.transportCharge) || 0) + currentAmount,
      subtotal: currentAmount,
      total: currentAmount,
    };
    const savedBill = await dispatch(createBill(bill)).unwrap();
    onGenerated(savedBill);
    reset();
  };

  return (
    <form className={styles.page} onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card>
        <BillFormFields />
        <div className={styles.totals}>
          <span>Current bill amount</span><strong>{formatCurrency(currentBillAmount)}</strong>
          <span>Previous pending</span><strong>{formatCurrency(previousPending)}</strong>
          <span>Transport charge</span><strong>{formatCurrency(transportCharge)}</strong>
          <span className={styles.grandLabel}>Total amount payable</span>
          <strong className={styles.grandTotal}>{formatCurrency(currentBillAmount + previousPending + transportCharge)}</strong>
        </div>
        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={() => navigate("/dashboard")}>Cancel</Button>
          <Button type="submit" disabled={invalid} loading={submitting}><Icon name="file" size={17} /> Generate PDF</Button>
        </div>
      </Card>
    </form>
  );
};

const CreateBillForm = reduxForm({
  form: "createBill",
  validate: validateBill,
})(CreateBillFormView);

const CreateBillPage = () => {
  const dispatch = useDispatch();
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    dispatch(initialize("createBill", initialBillValues));
  }, [dispatch]);

  const handleGenerated = (bill) => {
    setError("");
    setPreview(bill);
  };

  const handleDownload = async () => {
    setError("");
    setDownloading(true);
    try {
      await downloadInvoicePdf(preview);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : String(downloadError));
    } finally {
      setDownloading(false);
    }
  };

  if (preview) {
    return (
      <div className={styles.previewPage}>
        <div className={styles.previewHeading}>
          <div><Heading>Invoice preview</Heading><Text>{preview.id} is ready. Review the invoice before downloading.</Text></div>
          <span className={styles.previewStatus}><Icon name="check" size={15} /> Bill saved</span>
        </div>
        <Card className={styles.previewCard}>
          <InvoicePreview bill={preview} />
          <div className={styles.previewActions}>
            <Button variant="secondary" onClick={() => setPreview(null)}>Create another bill</Button>
            <Button size="large" loading={downloading} onClick={handleDownload}>
              <Icon name="download" size={17} /> Generate &amp; Download PDF
            </Button>
          </div>
          {error && <Text className={styles.error} role="alert">{error}</Text>}
        </Card>
      </div>
    );
  }

  return (
    <div className={styles.createPage}>
      <CreateBillForm onGenerated={handleGenerated} />
      {error && <Text className={styles.error} role="alert">{error}</Text>}
    </div>
  );
};

export default CreateBillPage;
