import { getDailyLimit, getTodaySales } from "../controllers/reports.js";

export const handleReportRoute = async (request, env, url) => {
  const method = request.method.toUpperCase();
  if (url.pathname === "/reports/today" && method === "GET") return getTodaySales(env, url);
  if (url.pathname === "/daily-limit" && method === "GET") return getDailyLimit(env);
  return null;
};
