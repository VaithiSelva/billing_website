const DEMO_EMAIL = "admin@gmail.com";
const DEMO_PASSWORD = "Admin@123";

export const submitRequest = async (url, values) => {
  if (url !== "/login") {
    throw new Error(`No demo API is configured for ${url}.`);
  }

  await new Promise((resolve) => window.setTimeout(resolve, 450));

  if (values.email !== DEMO_EMAIL || values.password !== DEMO_PASSWORD) {
    throw new Error("The email or password is incorrect. Please try again.");
  }

  return {
    id: "demo-admin",
    name: "Admin User",
    email: DEMO_EMAIL,
    role: "Administrator",
  };
};
