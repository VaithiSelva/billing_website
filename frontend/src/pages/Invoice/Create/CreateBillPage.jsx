import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { initialize } from "redux-form";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Heading from "../../../components/Heading/Heading";
import Text from "../../../components/Text/Text";
import CreateBillForm from "../../../components/BillForm/CreateBillForm";
import { createBill } from "../../../redux/billSlice";
import { initialBillValues, submitBillForm } from "../../../utils/billForm";
import { fetchTodaySalesRequest } from "../../../services/api";
import styles from "./style.module.css";

const CreateBillPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(initialize("createBill", initialBillValues, true));
  }, [dispatch]);

  const onSubmit = (values) => submitBillForm(values, {}, async (bill) => {
    const savedBill = await dispatch(createBill(bill)).unwrap();
    fetchTodaySalesRequest().catch((requestError) => {
      const message = requestError instanceof Error ? requestError.message : String(requestError);
      toast.warning(`Invoice saved, but sales report refresh failed: ${message}`);
    });
    toast.success("Invoice created successfully.");
    navigate(`/dashboard/bills/${encodeURIComponent(savedBill.id)}`);
  });

  return (
    <div className={styles.createPage}>
      <div className={styles.pageHeading}>
        <div>
          <Heading>Invoice details</Heading>
          <Text>Enter customer, product, and payment details to save an invoice.</Text>
        </div>
      </div>
      <CreateBillForm
        formName="createBill"
        initialValues={initialBillValues}
        onSubmit={onSubmit}
        onCancel={() => navigate("/dashboard")}
      />
    </div>
  );
};

export default CreateBillPage;
