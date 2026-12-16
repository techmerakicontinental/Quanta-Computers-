import Link from "next/link";
import { prisma } from "@/lib/db";
import { paging, type Query } from "@/lib/admin/data";
import { money } from "@/lib/catalog";
import { DataTable, Pagination, StatusBadge, Field } from "./ui";
import { ActionForm } from "./forms";
import {
  syncPayment,
  requestRefund,
  reconcileRefund,
} from "@/lib/admin/payment-actions";
export async function Payments({ q }: { q: Query }) {
  const { page, skip, take } = paging(q);
  const where = {
    ...(q.q
      ? {
          OR: [
            { providerPaymentId: { contains: q.q } },
            { providerOrderId: { contains: q.q } },
            { order: { orderNumber: { contains: q.q } } },
          ],
        }
      : {}),
    ...(["cod", "razorpay"].includes(q.method ?? "")
      ? { provider: q.method }
      : {}),
    ...([
      "PENDING",
      "PAID",
      "FAILED",
      "REFUNDED",
      "PARTIALLY_REFUNDED",
      "AUTHORIZED",
    ].includes(q.status ?? "")
      ? { status: q.status as "PAID" }
      : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            user: { select: { email: true } },
          },
        },
        refunds: true,
      },
      skip,
      take,
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.count({ where }),
  ]);
  return (
    <>
      <p>
        Online payment states are obtained from Razorpay. No manual online “mark
        paid” action is available.
      </p>
      <form className="admin-filters">
        <input
          name="q"
          defaultValue={q.q}
          placeholder="Transaction or order reference"
        />
        <select name="method" defaultValue={q.method}>
          <option value="">All methods</option>
          <option value="razorpay">Razorpay</option>
          <option value="cod">COD</option>
        </select>
        <select name="status" defaultValue={q.status}>
          <option value="">All statuses</option>
          {["PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
        <button>Filter</button>
        <Link href="/api/admin/export?type=payments">Export CSV</Link>
      </form>
      <DataTable
        headers={[
          "Reference",
          "Order / Customer",
          "Amount",
          "Refunded",
          "Date",
          "Status",
          "Actions",
        ]}
      >
        {rows.map((p) => (
          <tr key={p.id}>
            <td>
              {p.providerPaymentId ?? p.providerOrderId ?? p.id}
              <small>{p.provider}</small>
            </td>
            <td>
              <Link href={"/admin/orders/" + p.orderId}>
                {p.order.orderNumber}
              </Link>
              <small>{p.order.user?.email}</small>
            </td>
            <td>{money(Number(p.amount))}</td>
            <td>{money(Number(p.refundedAmount))}</td>
            <td>{(p.paidAt ?? p.createdAt).toLocaleString("en-IN")}</td>
            <td>
              <StatusBadge value={p.status} />
            </td>
            <td>
              {p.provider === "razorpay" && (
                <>
                  <ActionForm action={syncPayment}>
                    <input type="hidden" name="id" value={p.id} />
                    <button>Verify / sync</button>
                  </ActionForm>
                  {["PAID", "PARTIALLY_REFUNDED"].includes(p.status) && (
                    <details>
                      <summary>Refund payment</summary>
                      <ActionForm
                        action={requestRefund}
                        confirm="Submit a real refund to Razorpay? This transfers money back to the customer."
                      >
                        <input type="hidden" name="id" value={p.id} />
                        <Field
                          name="amount"
                          label="Refund amount (INR)"
                          type="number"
                          required
                        />
                        <Field name="reason" label="Reason" required />
                        <button>Submit refund</button>
                      </ActionForm>
                    </details>
                  )}
                  {p.refunds.map((r) => (
                    <div key={r.id}>
                      <p>
                        {money(Number(r.amount))} · {r.status} · {r.reason}
                      </p>
                      <ActionForm action={reconcileRefund}>
                        <input type="hidden" name="id" value={r.id} />
                        <button>Reconcile refund</button>
                      </ActionForm>
                    </div>
                  ))}
                </>
              )}
            </td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={page} total={total} path="/admin/payments" query={q} />
    </>
  );
}
