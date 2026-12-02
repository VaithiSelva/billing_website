import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Field } from "redux-form";
import AsyncForm from "../../components/AsyncForm/AsyncForm";
import Button from "../../components/Button/Button";
import FieldInput from "../../components/Field/Field";
import Heading from "../../components/Heading/Heading";
import Icon from "../../components/Icon/Icon";
import Text from "../../components/Text/Text";
import { setCredentials } from "../../redux/authSlice";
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
            <span className={styles.brandIcon}><Icon name="receipt" size={23} /></span>
            <span>Ledgerly</span>
          </div>
          <div className={styles.introCopy}>
            <span className={styles.eyebrow}>BILLING, MADE BRIGHTER</span>
            <Heading as="h1">Clarity for every transaction.</Heading>
            <Text>One calm, considered workspace for invoices, sales, and the details that keep your business moving.</Text>
            <div className={styles.trustLine}><span><Icon name="check" size={16} /></span> Everything in your business, in balance.</div>
          </div>
          <span className={styles.footerNote}>A smarter way to stay on top of every bill.</span>
        </section>

        <section className={styles.formPanel} aria-labelledby="login-title">
          <div className={styles.formHeader}>
            <span className={styles.welcome}>WELCOME BACK</span>
            <Heading as="h2" id="login-title">Sign in to Ledgerly</Heading>
            <Text>Enter your account details to continue.</Text>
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

          <div className={styles.demoBox}>
            <div className={styles.demoTitle}><Icon name="sparkle" size={16} /> Demo admin account</div>
            <div><span>Email</span><code>admin@gmail.com</code></div>
            <div><span>Password</span><code>Admin@123</code></div>
          </div>
          <Text className={styles.security}><span /> Secure demo workspace · No backend required</Text>
        </section>
      </div>
    </main>
  );
};

export default LoginPage;
