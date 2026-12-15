import { useSelector } from "react-redux";
import Card from "../../../components/Card/Card";
import Heading from "../../../components/Heading/Heading";
import Text from "../../../components/Text/Text";
import styles from "./style.module.css";

const ProfilePage = () => {
  const user = useSelector((state) => state.auth.user);
  return (
    <div className={styles.page}>
      <Heading>Profile</Heading>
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
    </div>
  );
};

export default ProfilePage;
