import { prisma } from "@/lib/db";
import { dateRange } from "./utils";
import type { Prisma } from "@prisma/client";
export type Query = Record<string, string | undefined>;
export function paging(q: Query) {
  const page = Math.max(1, Math.min(100000, Number(q.page) || 1));
  return { page, skip: (page - 1) * 20, take: 20 };
}
export function orderWhere(q: Query): Prisma.OrderWhereInput {
  return {
    ...(q.q
      ? {
          OR: [
            { orderNumber: { contains: q.q, mode: "insensitive" } },
            { user: { email: { contains: q.q, mode: "insensitive" } } },
            { user: { name: { contains: q.q, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...([
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ].includes(q.status ?? "")
      ? { status: q.status as Prisma.EnumOrderStatusFilter }
      : {}),
    ...([
      "PENDING",
      "PAID",
      "FAILED",
      "REFUNDED",
      "PARTIALLY_REFUNDED",
      "AUTHORIZED",
    ].includes(q.payment ?? "")
      ? { paymentStatus: q.payment as Prisma.EnumPaymentStatusFilter }
      : {}),
    ...(q.range ? { createdAt: dateRange(q) } : {}),
  };
}
export async function dashboard(q: Query) {
  const dates = dateRange(q);
  const [revenueRows, orderRows, orders, customers, products, pending, low, recentCustomers, sellers, categories] = await Promise.all([
    prisma.$queryRaw<{day:string;value:Prisma.Decimal}[]>`SELECT TO_CHAR((COALESCE(p."paidAt",p."createdAt") + INTERVAL '5 hours 30 minutes')::date, 'YYYY-MM-DD') AS day, SUM(p.amount-p."refundedAmount") AS value FROM "Payment" p JOIN "Order" o ON o.id=p."orderId" WHERE p.status IN ('PAID','PARTIALLY_REFUNDED') AND o.status<>'CANCELLED' AND COALESCE(p."paidAt",p."createdAt") BETWEEN ${dates.gte} AND ${dates.lte} GROUP BY day ORDER BY day`,
    prisma.$queryRaw<{day:string;value:bigint}[]>`SELECT TO_CHAR(("createdAt" + INTERVAL '5 hours 30 minutes')::date, 'YYYY-MM-DD') AS day, COUNT(*) AS value FROM "Order" WHERE "createdAt" BETWEEN ${dates.gte} AND ${dates.lte} GROUP BY day ORDER BY day`,
    prisma.order.findMany({where:{createdAt:dates},include:{user:{select:{name:true,email:true}},_count:{select:{items:true}}},orderBy:{createdAt:'desc'},take:8}),
    prisma.user.count({where:{role:'CUSTOMER'}}), prisma.product.count(), prisma.order.count({where:{status:'PENDING'}}), lowStockCount(),
    prisma.user.findMany({where:{role:'CUSTOMER'},select:{id:true,email:true,name:true,createdAt:true},orderBy:{createdAt:'desc'},take:5}),
    prisma.$queryRaw<{name:string;value:bigint}[]>`SELECT i."nameSnapshot" AS name,SUM(i.quantity) AS value FROM "OrderItem" i JOIN "Order" o ON o.id=i."orderId" WHERE o."paymentStatus"='PAID' AND o.status<>'CANCELLED' AND o."createdAt" BETWEEN ${dates.gte} AND ${dates.lte} GROUP BY name ORDER BY value DESC LIMIT 8`,
    prisma.$queryRaw<{name:string;value:Prisma.Decimal}[]>`SELECT COALESCE(i."detailsSnapshot"->>'category','Uncategorized') AS name,SUM(i.quantity*i."unitPrice") AS value FROM "OrderItem" i JOIN "Order" o ON o.id=i."orderId" WHERE o."paymentStatus"='PAID' AND o.status<>'CANCELLED' AND o."createdAt" BETWEEN ${dates.gte} AND ${dates.lte} GROUP BY name ORDER BY value DESC LIMIT 8`
  ]);
  const monthly=new Map<string,number>();const weekly=new Map<string,number>();
  for(const r of revenueRows){const month=r.day.slice(0,7);monthly.set(month,(monthly.get(month)??0)+Number(r.value));const dt=new Date(r.day+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()-((dt.getUTCDay()+6)%7));const week=dt.toISOString().slice(0,10);weekly.set(week,(weekly.get(week)??0)+Number(r.value));}
  return {revenue:revenueRows.reduce((n,r)=>n+Number(r.value),0),orderCount:orderRows.reduce((n,r)=>n+Number(r.value),0),orders,customers,products,pending,low,recentCustomers,revenuePoints:revenueRows.map(r=>({label:r.day.slice(5),value:Number(r.value)})),orderPoints:orderRows.map(r=>({label:r.day.slice(5),value:Number(r.value)})),monthly:[...monthly].map(([label,value])=>({label,value})),weekly:[...weekly].map(([label,value])=>({label,value})),sellers:sellers.map(r=>[r.name,Number(r.value)] as const),categories:categories.map(r=>[r.name,Number(r.value)] as const)};
}
export async function lowStockCount(){const result=await prisma.$queryRaw<{count:bigint}[]>`SELECT COUNT(*) AS count FROM "Inventory" WHERE quantity-reserved <= "lowStockThreshold"`;return Number(result[0]?.count??0);}
