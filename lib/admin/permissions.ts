export const sections = [
  "dashboard",
  "orders",
  "inquiries",
  "products", "product-images",
  "categories",
  "brands",
  "inventory",
  "customers",
  "pc-builder",
  "payments",
  "reviews",
  "coupons",
  "banners",
  "reports",
  "settings",
  "activity",
] as const;
export type Section = (typeof sections)[number];
export const roles = [
  "SUPER_ADMIN",
  "ADMIN",
  "INVENTORY_MANAGER",
  "ORDER_MANAGER",
] as const;
export type AdminRole = (typeof roles)[number];
export function permitted(role: string, section: Section) {
  return (
    role === "SUPER_ADMIN" ||
    role === "ADMIN" ||
    (role === "INVENTORY_MANAGER" &&
      [
        "dashboard",
        "products", "product-images",
        "categories",
        "brands",
        "inventory",
        "pc-builder",
      ].includes(section)) ||
    (role === "ORDER_MANAGER" && ["dashboard", "orders"].includes(section))
  );
}
