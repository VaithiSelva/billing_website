import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Field } from "redux-form";
import AsyncForm from "../../../components/AsyncForm/AsyncForm";
import Button from "../../../components/Button/Button";
import FieldInput from "../../../components/Field/Field";
import Heading from "../../../components/Heading/Heading";
import Icon from "../../../components/Icon/Icon";
import Text from "../../../components/Text/Text";
import { setCredentials } from "../../../redux/authSlice";
import styles from "./style.module.css";

const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSuccess = (user) => {
    dispatch(setCredentials(user));
    navigate("/dashboard", { replace: true });
  };

  return (
    <main className={styles.page}>
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.loginLayout}>
        <section className={styles.intro}>
          <div className={styles.brand}>
            <img className={styles.brandLogo} src={`${import.meta.env.BASE_URL}skr-vegetables-white-logo.png`} alt="SKR Vegetables" />
          </div>
          <div className={styles.introCopy}>
            <span className={styles.eyebrow}>ALL OVER INDIA</span>
            <Heading as="h1">Billing Management</Heading>
            <Text>SK RAMACHANDRA · Avudaiyanoor, Tenkasi - 627 808</Text>
            <div className={styles.trustLine}>
              <span><Icon name="check" size={16} /></span>
              81241 21218 / 80728 19516 / 87609 09395
            </div>
          </div>
          <span className={styles.footerNote}>SKR Vegetables billing workspace</span>
        </section>

        <section className={styles.formPanel} aria-labelledby="login-title">
          <div className={styles.formHeader}>
            <span className={styles.welcome}>WELCOME BACK</span>
            <Heading as="h2" id="login-title">Billing Management</Heading>
            <Text>Sign in to manage SKR Vegetables invoices.</Text>
          </div>

          <AsyncForm url="/login" onSuccess={handleSuccess}>
            {({ loading }) => (
              <>
                <Field
                  name="email"
                  component={FieldInput}
                  type="email"
                  label="Email address"
                  placeholder="you@company.com"
                  autoComplete="username"
                  required
                />
                <Field
                  name="password"
                  component={FieldInput}
                  type="password"
                  label="Password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <Button type="submit" size="large" loading={loading} className={styles.submit}>
                  Sign in <Icon name="chevron" size={17} />
                </Button>
              </>
            )}
          </AsyncForm>

          <Text className={styles.security}><span /> Protected by a secure server-side session</Text>
        </section>
      </div>
    </main>
  );
};

export default LoginPage;
