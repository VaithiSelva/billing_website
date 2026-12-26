import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Button from "../../../components/Button/Button";
import Card from "../../../components/Card/Card";
import FieldInput from "../../../components/Field/Field";
import Heading from "../../../components/Heading/Heading";
import Text from "../../../components/Text/Text";
import { apiRequest } from "../../../services/api";
import styles from "./style.module.css";

const ProfilePage = () => {
  const user = useSelector((state) => state.auth.user);
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const isAdmin = user?.role === "Administrator";

  const generateRecoveryCodes = async (event) => {
    event.preventDefault();
    setError("");
    setGenerating(true);
    try {
      const result = await apiRequest("/auth/recovery-codes", {
        method: "POST",
        body: JSON.stringify({ password, otp }),
      });
      if (!Array.isArray(result?.recoveryCodes) || result.recoveryCodes.length !== 10) {
        throw new Error("The recovery codes response is invalid. Try generating a new set.");
      }
      setRecoveryCodes(result.recoveryCodes);
      setPassword("");
      setOtp("");
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : "Recovery codes could not be generated.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className={styles.page}>
      <Heading>Profile &amp; security</Heading>
      <div className={styles.grid}>
        <Card className={styles.profileCard}>
          <span className={styles.avatar}>{user?.name?.slice(0, 1) || "A"}</span>
          <h2>{user?.name || "Administrator"}</h2>
          <Text>{user?.email || "Signed-in account"}</Text>
        </Card>
        <Card className={styles.shopCard}>
          <img src={`${import.meta.env.BASE_URL}skr-vegetables-white-logo.png`} alt="SKR Vegetables" />
          <div>
            <h2>SK RAMACHANDRA</h2>
            <strong>SKR VEGETABLES</strong>
            <Text>ALL OVER INDIA</Text>
            <Text>Avudaiyanoor, Tenkasi - 627 808</Text>
            <Text>81241 21218 / 80728 19516 / 87609 09395</Text>
          </div>
        </Card>
      </div>
      {isAdmin && (
        <Card className={styles.securityCard}>
          <div className={styles.securityHeader}>
            <div>
              <Heading as="h2">Account security</Heading>
              <Text>
                Authenticator sign-in: {user.twoFactorEnabled ? "Enabled" : "Not enabled"}
              </Text>
            </div>
          </div>
          {user.twoFactorEnabled ? (
            recoveryCodes ? (
              <div className={styles.recoveryResult}>
                <Text role="status">
                  Save these codes now. They are shown only once, and generating a new set
                  invalidates this set.
                </Text>
                <div className={styles.recoveryCodes} aria-label="One-time recovery codes">
                  {recoveryCodes.map((code) => <code key={code}>{code}</code>)}
                </div>
                <Button type="button" onClick={() => setRecoveryCodes(null)}>
                  I&apos;ve saved these codes
                </Button>
              </div>
            ) : (
              <form className={styles.securityForm} onSubmit={generateRecoveryCodes}>
                <Text>
                  Generate or replace 10 one-time admin recovery codes. Confirm your password
                  and current authenticator code. Previous recovery codes will stop working.
                </Text>
                <FieldInput
                  label="Current password"
                  type="password"
                  name="recovery-codes-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
                <FieldInput
                  label="Current 6-digit authenticator code"
                  name="recovery-codes-otp"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                />
                {error && <Text className={styles.securityError} role="alert">{error}</Text>}
                <Button type="submit" loading={generating}>
                  Generate recovery codes
                </Button>
              </form>
            )
          ) : (
            <Text>
              Enable authenticator sign-in for this account from{" "}
              <Link to="/dashboard/users">Users</Link> before generating recovery codes.
            </Text>
          )}
        </Card>
      )}
    </div>
  );
};

export default ProfilePage;
