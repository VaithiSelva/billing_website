import { useState } from "react";
import { toast } from "react-toastify";
import Button from "../../../components/Button/Button";
import Card from "../../../components/Card/Card";
import FieldInput from "../../../components/Field/Field";
import Heading from "../../../components/Heading/Heading";
import Text from "../../../components/Text/Text";
import { apiRequest } from "../../../services/api";
import styles from "../Profile/style.module.css";

const ChangePasswordPage = () => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const changePassword = async (event) => {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      const result = await apiRequest("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(result?.message || "Password updated successfully.");
    } catch (requestError) {
      setError(requestError instanceof Error
        ? requestError.message
        : "Password could not be updated.");
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className={styles.page}>
      <Card className={styles.passwordCard}>
        <div className={styles.securityHeader}>
          <div>
            <Heading as="h2">Change password</Heading>
            <Text>Confirm your current password. Other signed-in sessions will be signed out.</Text>
          </div>
        </div>
        <form className={styles.securityForm} onSubmit={changePassword}>
          <FieldInput
            label="Current password"
            type="password"
            name="change-current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
          <FieldInput
            label="New password"
            type="password"
            name="change-new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            autoComplete="new-password"
            required
          />
          <FieldInput
            label="Confirm new password"
            type="password"
            name="change-confirm-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            required
          />
          <Text>Password must be 12–1024 characters and include uppercase, lowercase, number, and symbol.</Text>
          {error && <Text className={styles.securityError} role="alert">{error}</Text>}
          <Button type="submit" loading={changingPassword}>Update password</Button>
        </form>
      </Card>
    </div>
  );
};

export default ChangePasswordPage;
