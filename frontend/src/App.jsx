import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { restoreSession } from "./redux/authSlice";
import AppRoutes from "./routes/AppRoutes";

const App = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  return <AppRoutes />;
};

export default App;
