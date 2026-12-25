import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Field } from "redux-form";
import { QRCodeSVG } from "qrcode.react";
import AsyncForm from "../../../components/AsyncForm/AsyncForm";
import Button from "../../../components/Button/Button";
import FieldInput from "../../../components/Field/Field";
import Heading from "../../../components/Heading/Heading";
import Icon from "../../../components/Icon/Icon";
import Text from "../../../components/Text/Text";
import { setCredentials } from "../../../redux/authSlice";
import { apiRequest } from "../../../services/api";
import styles from "./style.module.css";

const LoginPage = ({ mode = "login" }) => {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const isForgotPassword = mode === "forgot-password";
  const isAdminRecovery = mode === "admin-account-recovery";
  const isVerifyOtp = mode === "verify-otp";
  const verification = location.state || {};
  const email = verification.email || "";
  const [recoveryEmail, setRecoveryEmail] = useState(email);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [newRecoveryCodes, setNewRecoveryCodes] = useState(null);
  const [recoveredUser, setRecoveredUser] = useState(null);

  const handleSuccess = (user) => {
    if (user?.twoFactorRequired) {
      navigate("/verify-otp", {
        state: { ...user },
        replace: true,
      });
      return;
    }
    dispatch(setCredentials(user));
    navigate("/dashboard", { replace: true });
  };

  const submitRecovery = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const result = await apiRequest("/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: recoveryEmail, otp, password }),
      });
      setMessage(result.message);
      setOtp("");
      setPassword("");
      setConfirmPassword("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The password could not be reset.");
    } finally {
      setLoading(false);
    }
  };

  const submitAdminRecovery = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest("/login/admin-recovery", {
        method: "POST",
        body: JSON.stringify({
          email: recoveryEmail,
          password,
          recoveryCode,
        }),
      });
      navigate("/verify-otp", {
        state: { ...result },
        replace: true,
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Account recovery failed.");
    } finally {
      setLoading(false);
    }
  };

  const submitOtp = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest("/login/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          email,
          otp,
          challenge: verification.challenge,
          token: verification.token,
        }),
      });
      if (result.recoveryCodes !== undefined) {
        if (!Array.isArray(result.recoveryCodes) || result.recoveryCodes.length !== 10) {
          throw new Error("Recovery codes could not be loaded. Sign in and generate a new set from Profile & security.");
        }
        setNewRecoveryCodes(result.recoveryCodes);
        setRecoveredUser(result.user);
        return;
      }
      dispatch(setCredentials(result.user));
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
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
          {newRecoveryCodes ? (
            <>
              <div className={styles.formHeader}>
                <span className={styles.welcome}>ADMIN ACCOUNT SECURITY</span>
                <Heading as="h2" id="login-title">Save your recovery codes</Heading>
                <Text>
                  These codes are shown only once. Store them somewhere safe; each code works once
                  to reset your authenticator.
                </Text>
              </div>
              <div className={styles.recoveryCodes} aria-label="One-time recovery codes">
                {newRecoveryCodes.map((code) => <code key={code}>{code}</code>)}
              </div>
              <Text className={styles.recoveryWarning}>
                Generating another set later invalidates every code in this set.
              </Text>
              <Button
                type="button"
                size="large"
                className={styles.submit}
                disabled={!recoveredUser}
                onClick={() => {
                  dispatch(setCredentials(recoveredUser));
                  navigate("/dashboard", { replace: true });
                }}
              >
                I&apos;ve saved the codes
              </Button>
            </>
          ) : isForgotPassword ? (
            <>
              <div className={styles.formHeader}>
                <span className={styles.welcome}>ACCOUNT RECOVERY</span>
                <Heading as="h2" id="login-title">Forgot password</Heading>
                <Text>Verify with your authenticator app and choose a new password.</Text>
              </div>
              <form className={styles.recoveryForm} onSubmit={submitRecovery}>
                <FieldInput
                  label="Email address"
                  type="email"
                  name="recovery-email"
                  value={recoveryEmail}
                  onChange={(event) => setRecoveryEmail(event.target.value)}
                  autoComplete="username"
                  required
                />
                <FieldInput
                  label="6-digit authenticator code"
                  name="recovery-otp"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                />
                <FieldInput
                  label="New password"
                  type="password"
                  name="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                />
                <FieldInput
                  label="Confirm new password"
                  type="password"
                  name="confirm-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                />
                <Text>Use 12+ characters with uppercase, lowercase, number, and symbol.</Text>
                {message && <Text className={styles.recoveryMessage} role="status">{message}</Text>}
                {error && <Text className={styles.recoveryError} role="alert">{error}</Text>}
                <Button type="submit" size="large" loading={loading} className={styles.submit}>
                  Reset password
                </Button>
              </form>
              <Link className={styles.forgotLink} to="/">Back to login</Link>
            </>
          ) : isAdminRecovery ? (
            <>
              <div className={styles.formHeader}>
                <span className={styles.welcome}>ACCOUNT RECOVERY</span>
                <Heading as="h2" id="login-title">Admin Account Recovery</Heading>
                <Text>Enter your registered email, password, and one unused recovery code.</Text>
              </div>
              <form className={styles.recoveryForm} onSubmit={submitAdminRecovery}>
                <FieldInput
                  label="Registered email"
                  type="email"
                  name="admin-recovery-email"
                  value={recoveryEmail}
                  onChange={(event) => setRecoveryEmail(event.target.value)}
                  autoComplete="username"
                  required
                />
                <FieldInput
                  label="Password"
                  type="password"
                  name="admin-recovery-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
                <FieldInput
                  label="Recovery code"
                  name="admin-recovery-code"
                  value={recoveryCode}
                  onChange={(event) => setRecoveryCode(event.target.value)}
                  autoComplete="off"
                  required
                />
                {error && <Text className={styles.recoveryError} role="alert">{error}</Text>}
                <Button type="submit" size="large" loading={loading} className={styles.submit}>
                  Verify recovery code
                </Button>
              </form>
              <Link className={styles.forgotLink} to="/">Back to login</Link>
            </>
          ) : isVerifyOtp ? (
            verification.email && verification.challenge && verification.token ? (
              <>
                <div className={styles.formHeader}>
                  <span className={styles.welcome}>
                    {verification.setupRequired ? "AUTHENTICATOR SETUP" : "TWO-STEP VERIFICATION"}
                  </span>
                  <Heading as="h2" id="login-title">
                    {verification.recoveryCompleted
                      ? "Set up your new authenticator"
                      : verification.setupRequired
                        ? "Set up your authenticator"
                        : "Enter authenticator code"}
                  </Heading>
                  <Text>
                    {verification.recoveryCompleted
                      ? "Your old authenticator has been reset. Scan this QR code with a new authenticator app, then enter its 6-digit code."
                      : verification.setupRequired
                        ? "Scan this QR code with your authenticator app, then enter the 6-digit code."
                      : "Enter the current 6-digit code from your authenticator app."}
                  </Text>
                </div>
                <form className={styles.recoveryForm} onSubmit={submitOtp}>
                  {verification.setupRequired && (
                    <>
                      {verification.otpauthUrl ? (
                        <div className={styles.qrCode}>
                          <QRCodeSVG
                            value={verification.otpauthUrl}
                            size={184}
                            level="M"
                            title="Scan with your authenticator app"
                          />
                        </div>
                      ) : (
                        <Text className={styles.qrFallback} role="status">
                          QR code unavailable. Enter the setup key below in your authenticator app.
                        </Text>
                      )}
                      <Text className={styles.setupKeyLabel}>Can&apos;t scan? Enter this setup key manually.</Text>
                      <div className={styles.totpSecret} aria-label="Authenticator setup key">
                        {verification.secret}
                      </div>
                    </>
                  )}
                  <FieldInput
                    label="6-digit code"
                    name="otp"
                    value={otp}
                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                  />
                  {error && <Text className={styles.recoveryError} role="alert">{error}</Text>}
                  <Button type="submit" size="large" loading={loading} className={styles.submit}>
                    {verification.setupRequired ? "Verify and enable" : "Verify and sign in"}
                  </Button>
                </form>
                <Link className={styles.forgotLink} to="/">Back to login</Link>
              </>
            ) : (
              <>
                <div className={styles.formHeader}>
                  <span className={styles.welcome}>TWO-STEP VERIFICATION</span>
                  <Heading as="h2" id="login-title">Verification unavailable</Heading>
                  <Text>Sign in again to restart verification.</Text>
                </div>
                <Link className={styles.forgotLink} to="/">Back to login</Link>
              </>
            )
          ) : (
            <>
              <div className={styles.formHeader}>
                <span className={styles.welcome}>WELCOME BACK</span>
                <Heading as="h2" id="login-title">Billing Management</Heading>
                <Text>Sign in to manage SKR Vegetables invoices.</Text>
              </div>
              <AsyncForm url="/login" onSuccess={handleSuccess}>
                {({ loading: formLoading }) => (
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
                    <Button type="submit" size="large" loading={formLoading} className={styles.submit}>
                      Sign in <Icon name="chevron" size={17} />
                    </Button>
                    <Link
                      className={styles.forgotLink}
                      to="/forgot-password"
                    >
                      Forgot password?
                    </Link>
                    <Link className={styles.forgotLink} to="/admin-account-recovery">
                      Admin Account Recovery
                    </Link>
                  </>
                )}
              </AsyncForm>
              <Text className={styles.security}><span /> Protected by a secure server-side session</Text>
            </>
          )}
        </section>
      </div>
    </main>
  );
};

export default LoginPage;
