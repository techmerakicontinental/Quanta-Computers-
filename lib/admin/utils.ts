import { Prisma } from "@prisma/client";
import type { requireAdmin } from "./auth";
export type Actor = Awaited<ReturnType<typeof requireAdmin>>;
export async function audit(
  tx: Prisma.TransactionClient,
  actor: Actor,
  action: string,
  recordId: string,
  details: Prisma.InputJsonValue = {},
) {
  await tx.adminActivity.create({
    data: {
      actorId: actor.id,
      actorEmail: actor.email,
      action,
      recordId,
      details,
    },
  });
}
export const orderTransitions: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};
export function csvCell(value: unknown) {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export function dateRange(q: Record<string,string|undefined>){
 const india=new Date(Date.now()+330*60000);const today=india.toISOString().slice(0,10);const range=q.range??'30';let start=today;let end=today;
 if(range==='custom'){start=q.from??'';end=q.until??'';}else if(range==='year')start=today.slice(0,4)+'-01-01';else{const d=new Date(today+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-({today:0,'7':6,'30':29,'90':89}[range]??29));start=d.toISOString().slice(0,10);}
 const gte=new Date(start+'T00:00:00+05:30');const lte=new Date(end+'T23:59:59.999+05:30');if(!Number.isFinite(+gte)||!Number.isFinite(+lte)||gte>lte)throw new Error('Invalid date range');return{gte,lte};
}
