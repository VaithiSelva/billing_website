const productError = (message, status = 400) => Response.json({ message }, { status });

const readProductName = (body) => {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  return name && name.length <= 200 ? name : null;
};

const parseProductId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const readBody = async (request) => {
  try {
    return await request.json();
  } catch {
    return null;
  }
};

const findDuplicate = async (db, name, excludedId = null) => db.prepare(`
  SELECT id FROM products
  WHERE lower(name) = lower(?) AND is_active = 1 ${excludedId ? "AND id != ?" : ""}
`).bind(...(excludedId ? [name, excludedId] : [name])).first();

const mapProduct = (product) => ({
  id: product.id,
  name: product.name,
  sortOrder: product.sort_order,
  status: Number(product.is_active) ? "Active" : "Inactive",
});

export const getProducts = async (env, url) => {
  const search = (url.searchParams.get("search") || "").trim();
  const includeInactive = url.searchParams.get("includeInactive") === "true";
  const rows = await env.DB.prepare(`
    SELECT id, name, sort_order, is_active FROM products
    WHERE (? = 1 OR is_active = 1) AND name LIKE ?
    ORDER BY sort_order, name COLLATE NOCASE
  `).bind(includeInactive ? 1 : 0, `%${search}%`).all();
  return Response.json({ products: (rows.results || []).map(mapProduct) });
};

export const createProduct = async (request, env) => {
  const body = await readBody(request);
  const name = readProductName(body);
  if (!name) return productError("Enter a product name of up to 200 characters.");
  if (Object.prototype.hasOwnProperty.call(body || {}, "isActive")
    && typeof body.isActive !== "boolean") {
    return productError("Choose whether the product is active.");
  }
  const isActive = body?.isActive === false ? 0 : 1;
  const exactDuplicate = await env.DB.prepare(
    "SELECT id FROM products WHERE name = ?",
  ).bind(name).first();
  if (exactDuplicate || (isActive && await findDuplicate(env.DB, name))) {
    return productError("A product with this name already exists.", 409);
  }
  const order = await env.DB.prepare(
    "SELECT COALESCE(MAX(sort_order), 0) + 1 AS value FROM products",
  ).first();
  const inserted = await env.DB.prepare(`
    INSERT INTO products (name, sort_order, is_active) VALUES (?, ?, ?)
    RETURNING id
  `).bind(name, order.value, isActive).first();
  const product = await env.DB.prepare(`
    SELECT id, name, sort_order, is_active FROM products WHERE id = ?
  `).bind(inserted.id).first();
  return Response.json({ product: mapProduct(product) }, { status: 201 });
};

export const updateProduct = async (request, env, value) => {
  const id = parseProductId(value);
  if (!id) return productError("Enter a valid product ID.");
  const body = await readBody(request);
  const name = readProductName(body);
  if (!name) return productError("Enter a product name of up to 200 characters.");
  if (Object.prototype.hasOwnProperty.call(body || {}, "isActive")
    && typeof body.isActive !== "boolean") {
    return productError("Choose whether the product is active.");
  }
  const exists = await env.DB.prepare(
    "SELECT id, is_active FROM products WHERE id = ?",
  ).bind(id).first();
  if (!exists) return productError("Product not found.", 404);
  const isActive = Object.prototype.hasOwnProperty.call(body || {}, "isActive")
    ? (body.isActive ? 1 : 0)
    : Number(exists.is_active);
  if (isActive && await findDuplicate(env.DB, name, id)) {
    return productError("A product with this name already exists.", 409);
  }
  const product = await env.DB.prepare(`
    UPDATE products SET name = ?, is_active = ? WHERE id = ?
    RETURNING id, name, sort_order, is_active
  `).bind(name, isActive, id).first();
  return Response.json({ product: mapProduct(product) });
};

export const deleteProduct = async (env, value) => {
  const id = parseProductId(value);
  if (!id) return productError("Enter a valid product ID.");
  const results = await env.DB.batch([
    env.DB.prepare("UPDATE invoice_items SET product_id = NULL WHERE product_id = ?").bind(id),
    env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id),
  ]);
  if (!results[1]?.meta?.changes) return productError("Product not found.", 404);
  return new Response(null, { status: 204 });
};
