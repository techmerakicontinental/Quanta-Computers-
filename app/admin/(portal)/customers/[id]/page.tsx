import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { money } from "@/lib/catalog";
import { DataTable, Empty } from "@/components/admin/ui";
export default async function Customer({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin("customers");
  const { id } = await params;
  const c = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      disabled: true,
      profile: { select: { phone: true } },
      addresses: true,
      orders: { orderBy: { createdAt: "desc" } },
      builds: { select: { id: true, name: true, createdAt: true } },
      wishlist: {
        include: {
          items: {
            include: { product: { select: { name: true, slug: true } } },
          },
        },
      },
    },
  });
  if (!c) notFound();
  return (
    <>
      <section className="admin-panel">
        <h2>{c.name ?? c.email}</h2>
        <p>
          {c.email} · {c.profile?.phone ?? "No phone"}
          <br />
          Joined {c.createdAt.toLocaleString("en-IN")} ·{" "}
          {c.disabled ? "Disabled" : "Active"}
        </p>
        <h2>Addresses</h2>
        {c.addresses.map((a) => (
          <p key={a.id}>
            {a.recipient} · {a.line1} {a.line2}, {a.city}, {a.state}{" "}
            {a.postalCode} · {a.phone}
          </p>
        ))}
      </section>
      <h2>Order history</h2>
      <DataTable headers={["Order", "Date", "Total", "Status"]}>
        {c.orders.map((o) => (
          <tr key={o.id}>
            <td>
              <Link href={"/admin/orders/" + o.id}>{o.orderNumber}</Link>
            </td>
            <td>{o.createdAt.toLocaleDateString("en-IN")}</td>
            <td>{money(Number(o.total))}</td>
            <td>
              {o.status} / {o.paymentStatus}
            </td>
          </tr>
        ))}
      </DataTable>
      <div className="admin-grid">
        <section className="admin-panel">
          <h2>Saved builds</h2>
          {c.builds.map((b) => (
            <p key={b.id}>
              {b.name} · {b.createdAt.toLocaleDateString("en-IN")}
            </p>
          ))}
          {!c.builds.length && <Empty />}
        </section>
        <section className="admin-panel">
          <h2>Wishlist</h2>
          {c.wishlist?.items.map((i) => (
            <p key={i.id}>
              <Link href={"/product/" + i.product.slug}>{i.product.name}</Link>
            </p>
          ))}
          {!c.wishlist?.items.length && <Empty />}
        </section>
      </div>
    </>
  );
}
