import { reduxForm } from "redux-form";
import BillFormView from "./BillFormView";
import validateBill from "../../utils/validateBill";

const EditBillForm = reduxForm({
  form: "editBill",
  enableReinitialize: true,
  validate: validateBill,
})(BillFormView);

export default EditBillForm;
