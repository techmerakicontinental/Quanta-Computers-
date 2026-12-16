import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { prisma } from "@/lib/db";
import { csvCell, dateRange } from "@/lib/admin/utils";
import { orderWhere } from "@/lib/admin/data";
export async function GET(request: Request) {
  const q = Object.fromEntries(new URL(request.url).searchParams);
  const type = q.type ?? "orders";
  if (
    !["orders", "payments", "products", "inventory", "customers"].includes(type)
  )
    return new Response("Invalid report", { status: 400 });
  await requireAdmin(
    type as "orders" | "payments" | "products" | "inventory" | "customers",
  );
  let headers: string[] = [];
  let rows: unknown[][] = [];
  if (type === "orders") {
    headers = [
      "Order",
      "Customer",
      "Date",
      "Status",
      "Payment method",
      "Payment status",
      "Subtotal",
      "Shipping",
      "Discount",
      "Tax",
      "Total",
    ];
    rows = (
      await prisma.order.findMany({
        where: orderWhere(q),
        include: { user: { select: { email: true } } },
        take: 10000,
        orderBy: { createdAt: "desc" },
      })
    ).map((o) => [
      o.orderNumber,
      o.user?.email,
      o.createdAt.toISOString(),
      o.status,
      o.paymentMethod,
      o.paymentStatus,
      o.subtotal,
      o.shipping,
      o.discount,
      o.tax,
      o.total,
    ]);
  }
  if (type === "payments") {
    headers = [
      "Transaction",
      "Order",
      "Provider",
      "Amount",
      "Refunded",
      "Status",
      "Date",
    ];
    rows = (
      await prisma.payment.findMany({
        where: q.range ? { createdAt: dateRange(q) } : {},
        include: { order: { select: { orderNumber: true } } },
        take: 10000,
      })
    ).map((p) => [
      p.providerPaymentId ?? p.id,
      p.order.orderNumber,
      p.provider,
      p.amount,
      p.refundedAmount,
      p.status,
      p.createdAt.toISOString(),
    ]);
  }
  if (type === "products") {
    headers = [
      "SKU",
      "Name",
      "Category",
      "Brand",
      "Price",
      "Published",
      "Sample",
    ];
    rows = (
      await prisma.product.findMany({
        include: { category: true, brand: true },
        take: 10000,
      })
    ).map((p) => [
      p.sku,
      p.name,
      p.category.name,
      p.brand.name,
      p.price,
      p.isPublished,
      p.isSample,
    ]);
  }
  if (type === "inventory") {
    headers = [
      "SKU",
      "Product",
      "On hand",
      "Reserved",
      "Available",
      "Threshold",
    ];
    rows = (
      await prisma.inventory.findMany({
        include: { product: true },
        take: 10000,
      })
    ).map((p) => [
      p.product.sku,
      p.product.name,
      p.quantity,
      p.reserved,
      p.quantity - p.reserved,
      p.lowStockThreshold,
    ]);
  }
  if (type === "customers") {
    headers = ["Name", "Email", "Phone", "Joined", "Disabled"];
    rows = (
      await prisma.user.findMany({
        where: { role: "CUSTOMER" },
        select: {
          name: true,
          email: true,
          profile: { select: { phone: true } },
          createdAt: true,
          disabled: true,
        },
        take: 10000,
      })
    ).map((u) => [
      u.name,
      u.email,
      u.profile?.phone,
      u.createdAt.toISOString(),
      u.disabled,
    ]);
  }
  return new NextResponse(
    "\uFEFF" +
      [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n"),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="quanta-${type}.csv"`,
        "Cache-Control": "no-store",
      },
    },
  );
}
