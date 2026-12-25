import { useEffect, useMemo } from "react";
import { useDispatch } from "react-redux";
import { initialize } from "redux-form";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import EditBillForm from "../../../components/BillForm/EditBillForm";
import Button from "../../../components/Button/Button";
import Heading from "../../../components/Heading/Heading";
import Icon from "../../../components/Icon/Icon";
import Text from "../../../components/Text/Text";
import useInvoice from "../../../hooks/useInvoice";
import { updateBill } from "../../../redux/billSlice";
import { getBillFormValues, submitBillForm } from "../../../utils/billForm";
import { fetchTodaySalesRequest } from "../../../services/api";
import styles from "./style.module.css";

const EditBillPage = () => {
  const { billId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { bill, loading, error } = useInvoice(billId);
  const viewPath = `/dashboard/bills/${encodeURIComponent(billId)}`;
  const editInitialValues = useMemo(() => bill ? getBillFormValues(bill) : null, [bill]);

  useEffect(() => {
    if (bill) {
      dispatch(initialize("editBill", getBillFormValues(bill), true));
    }
  }, [bill, dispatch]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const onSubmit = (values) => submitBillForm(values, bill, async (updatedBill) => {
    await dispatch(updateBill({ ...updatedBill, id: bill.id })).unwrap();
    fetchTodaySalesRequest().catch((requestError) => {
      const message = requestError instanceof Error ? requestError.message : String(requestError);
      toast.warning(`Invoice saved, but sales report refresh failed: ${message}`);
    });
    toast.success("Invoice updated successfully.");
    navigate(viewPath);
  });

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <div>
          <Heading>Edit bill</Heading>
          <Text>{bill ? `Update invoice ${bill.id}. The invoice number will remain unchanged.` : "Edit the saved invoice."}</Text>
        </div>
        <Button variant="secondary" onClick={() => navigate(viewPath)}>
          <Icon name="chevron" size={16} /> Back to bill
        </Button>
      </div>
      {loading && <Text role="status">Loading bill details...</Text>}
      {bill && (
        <EditBillForm
          key={bill.id}
          formName="editBill"
          initialValues={editInitialValues}
          onSubmit={onSubmit}
          onCancel={() => navigate(viewPath)}
          isEditing
        />
      )}
    </div>
  );
};

export default EditBillPage;
