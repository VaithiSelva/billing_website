import {
  adminAccountRecovery,
  changePassword,
  forgotPassword,
  generateAdminRecoveryCodes,
  login,
  logout,
  verifyLoginOtp,
} from "../controllers/auth.js";

export const handleAuthRoute = async (request, env, pathname, method) => {
  if (pathname === "/login" && method === "POST") return login(request, env);
  if (pathname === "/login/admin-recovery" && method === "POST") {
    return adminAccountRecovery(request, env);
  }
  if (pathname === "/login/verify-otp" && method === "POST") return verifyLoginOtp(request, env);
  if (pathname === "/forgot-password" && method === "POST") return forgotPassword(request, env);
  if (pathname === "/logout" && method === "POST") return logout(request, env);
  return null;
};

export const handleAuthenticatedAuthRoute = async (request, env, pathname, method, session) => {
  if (pathname === "/auth/change-password" && method === "POST") {
    return changePassword(request, env, session);
  }
  if (pathname === "/auth/recovery-codes" && method === "POST") {
    return generateAdminRecoveryCodes(request, env, session);
  }
  return null;
};
