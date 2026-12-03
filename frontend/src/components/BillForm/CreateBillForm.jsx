import { reduxForm } from "redux-form";
import BillFormView from "./BillFormView";
import validateBill from "../../utils/validateBill";

const CreateBillForm = reduxForm({
  form: "createBill",
  validate: validateBill,
})(BillFormView);

export default CreateBillForm;
