"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package, Inbox,
  ShoppingCart,
  Tags,
  Boxes,
  Users,
  Cpu,
  CreditCard,
  Star,
  Ticket,
  Image,
  BarChart3,
  Settings,
  LogOut,
  Bell,
  Search,
  Activity,
  Building2,
} from "lucide-react";
import { signOut } from "@/app/auth/actions";
import {
  permitted,
  type AdminRole,
  type Section,
} from "@/lib/admin/permissions";
const links: [Section, string, typeof Package][] = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["inquiries", "PC inquiries", Inbox],
  ["orders", "Orders", ShoppingCart],
  ["products", "Products", Package],
  ["product-images", "Product Image Manager", Image],
  ["categories", "Categories", Tags],
  ["brands", "Brands", Building2],
  ["inventory", "Inventory", Boxes],
  ["customers", "Customers", Users],
  ["pc-builder", "Custom PC builds", Cpu],
  ["payments", "Payments", CreditCard],
  ["reviews", "Reviews", Star],
  ["coupons", "Coupons", Ticket],
  ["banners", "Banners", Image],
  ["reports", "Reports & analytics", BarChart3],
  ["settings", "Settings", Settings],
  ["activity", "Activity log", Activity],
];
export function AdminShell({
  children,
  email,
  role,
  lowStock,
}: {
  children: React.ReactNode;
  email: string;
  role: AdminRole;
  lowStock: number;
}) {
  const pathname = usePathname();
  const current = links.find(([s]) =>
    s === "dashboard"
      ? pathname === "/admin"
      : pathname.startsWith("/admin/" + s),
  );
  return (
    <div className="admin-app">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/admin">
          Q
          <span>
            QUANTA<small>COMPUTURES / ADMIN</small>
          </span>
        </Link>
        <p className="admin-nav-label">STORE OPERATIONS</p>
        <nav>
          {links
            .filter(([s]) => permitted(role, s))
            .map(([s, label, Icon]) => (
              <Link
                className={current?.[0] === s ? "active" : ""}
                href={s === "dashboard" ? "/admin" : "/admin/" + s}
                key={s}
              >
                <Icon size={17} />
                {label}
              </Link>
            ))}
        </nav>
        <form action={signOut}>
          <button>
            <LogOut size={17} /> Sign out
          </button>
        </form>
        <Link className="admin-store" href="/">
          View storefront ↗
        </Link>
      </aside>
      <div className="admin-body">
        <header className="admin-header">
          <div>
            <small>QUANTA / ADMINISTRATION</small>
            <h1>{current?.[1] ?? "Administration"}</h1>
          </div>
          <form
            action={
              permitted(role, "products") ? "/admin/products" : "/admin/orders"
            }
            className="admin-search"
          >
            <Search size={15} />
            <input
              aria-label="Search store records"
              name="q"
              placeholder="Search records…"
            />
          </form>
          <details className="admin-profile">
            <summary>
              <Bell size={18} />
              <span className="admin-dot" />
              {email.split("@")[0]}
            </summary>
            <div>
              <strong>{role.replaceAll("_", " ")}</strong>
              <p>{email}</p>
              {permitted(role, "inventory") && (
                <Link href="/admin/inventory?stock=low">
                  {lowStock} low-stock products
                </Link>
              )}
              <form action={signOut}>
                <button>Sign out</button>
              </form>
            </div>
          </details>
        </header>
        <main className="admin-main">{children}</main>
      </div>
    </div>
  );
}
