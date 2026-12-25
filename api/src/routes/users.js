import {
  createUser,
  deleteUser,
  listUsers,
  resetUserTotp,
  unlockUser,
  updateUser,
} from "../controllers/users.js";

export const handleUserRoute = async (request, env, pathname, method, session) => {
  if (pathname === "/users" && method === "GET") return listUsers(env, session, new URL(request.url));
  if (pathname === "/users" && method === "POST") return createUser(request, env, session);
  const match = pathname.match(/^\/users\/([^/]+)(\/unlock|\/totp\/reset)?$/);
  if (!match) return null;
  const userId = decodeURIComponent(match[1]);
  if (match[2] === "/unlock" && method === "POST") return unlockUser(env, session, userId);
  if (match[2] === "/totp/reset" && method === "POST") {
    return resetUserTotp(request, env, session, userId);
  }
  if (match[2]) return null;
  if (method === "PUT" || method === "PATCH") return updateUser(request, env, session, userId);
  if (method === "DELETE") return deleteUser(env, session, userId);
  return null;
};
