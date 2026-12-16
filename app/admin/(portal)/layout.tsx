import { AdminShell } from "@/components/admin/shell";
import { requireAdmin } from "@/lib/admin/auth";
import { lowStockCount } from "@/lib/admin/data";
import "../admin.css";
export const metadata={title:"Store administration",robots:{index:false,follow:false}};
export const dynamic = "force-dynamic";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  const lowStock = await lowStockCount();
  return (
    <AdminShell email={user.email} role={user.role} lowStock={lowStock}>
      {children}
    </AdminShell>
  );
}
