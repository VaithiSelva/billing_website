import { login, logout } from "../controllers/auth.js";

export const handleAuthRoute = async (request, env, pathname, method) => {
  if (pathname === "/login" && method === "POST") return login(request, env);
  if (pathname === "/logout" && method === "POST") return logout(request, env);
  return null;
};
