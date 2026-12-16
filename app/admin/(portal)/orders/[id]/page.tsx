import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";
import { updateOrder, collectCOD } from "@/lib/admin/actions";
import { orderTransitions } from "@/lib/admin/utils";
import { money } from "@/lib/catalog";
import { ActionForm, PrintButton } from "@/components/admin/forms";
import { DataTable, Field, StatusBadge } from "@/components/admin/ui";
export default async function OrderDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdmin("orders");
  const { id } = await params;
  const o = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { include: { profile: true } },
      items: true,
      payments: { include: { refunds: true } },
      history: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!o) notFound();
  const address = o.addressSnapshot as Record<string, string>;
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <h2>{o.orderNumber}</h2>
          <p>
            {o.createdAt.toLocaleString("en-IN")} ·{" "}
            <StatusBadge value={o.status} />
          </p>
        </div>
        <PrintButton />
      </div>
      <div className="admin-grid">
        <section className="admin-panel">
          <h2>Customer & shipping</h2>
          <p>
            {o.user?.name ?? address.recipient}
            <br />
            {o.user?.email}
            <br />
            {address.phone}
            <br />
            {[
              address.line1,
              address.line2,
              address.city,
              address.state,
              address.postalCode,
              address.country,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
          <h2>Billing address</h2>
          {o.billingSnapshot ? (
            <pre>{JSON.stringify(o.billingSnapshot, null, 2)}</pre>
          ) : (
            <p>Same as shipping address</p>
          )}
        </section>
        <section className="admin-panel">
          <h2>Invoice summary</h2>
          <dl>
            {[
              ["Subtotal", o.subtotal],
              ["Shipping", o.shipping],
              ["Discount", o.discount],
              ["Tax", o.tax],
              ["Total", o.total],
            ].map(([k, v]) => (
              <>
                <dt key={String(k) + "k"}>{String(k)}</dt>
                <dd key={String(k) + "v"}>{money(Number(v))}</dd>
              </>
            ))}
          </dl>
          <StatusBadge value={o.paymentStatus} />
          <p>{o.paymentMethod}</p>
        </section>
      </div>
      <DataTable
        headers={["Product", "SKU", "Quantity", "Unit price", "Line total"]}
      >
        {o.items.map((i) => (
          <tr key={i.id}>
            <td>
              {i.nameSnapshot}
              <details>
                <summary>Snapshot specifications</summary>
                <pre>{JSON.stringify(i.detailsSnapshot, null, 2)}</pre>
              </details>
            </td>
            <td>{i.skuSnapshot ?? "—"}</td>
            <td>{i.quantity}</td>
            <td>{money(Number(i.unitPrice))}</td>
            <td>{money(Number(i.unitPrice) * i.quantity)}</td>
          </tr>
        ))}
      </DataTable>
      <div className="admin-grid">
        <ActionForm
          action={updateOrder}
          confirm="Save these order changes? Cancellation restores stock once; online refunds are handled separately."
        >
          <h2>Manage order</h2>
          <input name="id" type="hidden" value={o.id} />
          <label>
            Status
            <select name="status" defaultValue={o.status}>
              {[o.status, ...orderTransitions[o.status]].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <Field
            name="trackingNumber"
            label="Tracking number"
            value={o.trackingNumber ?? ""}
          />
          <Field
            name="shippingCarrier"
            label="Shipping carrier"
            value={o.shippingCarrier ?? ""}
          />
          <label>
            Internal notes
            <textarea
              name="internalNotes"
              defaultValue={o.internalNotes ?? ""}
              rows={5}
            />
          </label>
          <button>Save order changes</button>
        </ActionForm>
        <section className="admin-panel">
          <h2>Status history</h2>
          <p>{o.createdAt.toLocaleString("en-IN")} · Order created</p>
          {o.history.map((h) => (
            <p key={h.id}>
              <StatusBadge value={h.status} /> ·{" "}
              {h.createdAt.toLocaleString("en-IN")}
              <br />
              {h.actorEmail}
              <br />
              {h.note}
            </p>
          ))}
          <h2>Payment records</h2>
          {o.payments.map((p) => (
            <div key={p.id}>
              <p>
                {p.provider} · {money(Number(p.amount))} · {p.status}
                <br />
                {p.providerPaymentId ?? p.providerOrderId ?? "Cash collection"}
                <br />
                {(p.paidAt ?? p.createdAt).toLocaleString("en-IN")}
              </p>
              {p.refunds.map((r) => (
                <p key={r.id}>
                  Refund {r.providerRefundId ?? r.id}: {money(Number(r.amount))}{" "}
                  · {r.status}
                </p>
              ))}
            </div>
          ))}
          {actor.role !== "ORDER_MANAGER" &&
            o.paymentMethod === "COD" &&
            o.status === "DELIVERED" &&
            o.paymentStatus !== "PAID" && (
              <ActionForm
                action={collectCOD}
                confirm="Confirm cash has actually been collected for this delivered order?"
              >
                <input type="hidden" name="id" value={o.id} />
                <button>Record COD collection</button>
              </ActionForm>
            )}
          <Link href="/admin/payments">Payment management →</Link>
        </section>
      </div>
    </>
  );
}
