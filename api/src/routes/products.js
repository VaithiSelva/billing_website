import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "../controllers/products.js";

export const handleProductRoute = async (request, env, url) => {
  const method = request.method.toUpperCase();
  if (url.pathname === "/products" && method === "GET") return getProducts(env, url);
  if (url.pathname === "/products" && method === "POST") return createProduct(request, env);
  const match = url.pathname.match(/^\/products\/([^/]+)$/);
  if (!match) return null;
  if (method === "PUT") return updateProduct(request, env, match[1]);
  if (method === "DELETE") return deleteProduct(env, match[1]);
  return null;
};
