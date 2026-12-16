import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";
import { sections, type Section } from "@/lib/admin/permissions";
import {
  Products,
  Orders,
  Inventory,
  Customers,
  Reviews,
} from "@/components/admin/lists";
import {
  Taxonomies,
  Coupons,
  Banners,
  Settings,
  Builds,
  Reports,
} from "@/components/admin/management";
import { Payments } from "@/components/admin/payments";
import { DataTable, Pagination } from "@/components/admin/ui";
import { paging, type Query } from "@/lib/admin/data";
export default async function SectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Query>;
}) {
  const { section } = await params;
  if (!sections.includes(section as Section)) notFound();
  await requireAdmin(section as Section);
  const q = await searchParams;
  switch (section) {
    case "products":
      return <Products q={q} />;
    case "orders":
      return <Orders q={q} />;
    case "inventory":
      return <Inventory q={q} />;
    case "customers":
      return <Customers q={q} />;
    case "reviews":
      return <Reviews q={q} />;
    case "categories":
    case "brands":
      return <Taxonomies kind={section} />;
    case "coupons":
      return <Coupons />;
    case "banners":
      return <Banners />;
    case "settings":
      return <Settings />;
    case "pc-builder":
      return <Builds />;
    case "reports":
      return <Reports q={q} />;
    case "payments":
      return <Payments q={q} />;
    case "activity": {
      const { page, skip, take } = paging(q);
      const [rows, total] = await Promise.all([
        prisma.adminActivity.findMany({
          skip,
          take,
          orderBy: { createdAt: "desc" },
        }),
        prisma.adminActivity.count(),
      ]);
      return (
        <>
          <DataTable headers={["Time", "Admin", "Action", "Record", "Details"]}>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.createdAt.toLocaleString("en-IN")}</td>
                <td>{r.actorEmail}</td>
                <td>{r.action}</td>
                <td>{r.recordId}</td>
                <td>
                  <pre>{JSON.stringify(r.details, null, 2)}</pre>
                </td>
              </tr>
            ))}
          </DataTable>
          <Pagination
            page={page}
            total={total}
            path="/admin/activity"
            query={q}
          />
        </>
      );
    }
    default:
      notFound();
  }
}
