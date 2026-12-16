"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "./auth";
import { audit } from "./utils";
import { fetchProviderPayment, paymentHeaders } from "./provider";
import type { ActionResult } from "@/components/admin/forms";
export async function syncPayment(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("payments");
  try {
    const id = z.string().min(1).parse(form.get("id"));
    const p = await prisma.payment.findUniqueOrThrow({ where: { id } });
    let paymentId = p.providerPaymentId;
    if (p.provider !== "razorpay")
      throw new Error("Only Razorpay payments can be synchronized.");
    if (!paymentId && p.providerOrderId) {
      const r = await fetch(
        `https://api.razorpay.com/v1/orders/${encodeURIComponent(p.providerOrderId)}/payments`,
        { headers: paymentHeaders(), cache: "no-store" },
      );
      if (!r.ok) throw new Error("Could not fetch provider order payments.");
      const list = z
        .object({
          items: z.array(z.object({ id: z.string(), status: z.string() })),
        })
        .parse(await r.json());
      paymentId =
        list.items.find(
          (x) => x.status === "captured" || x.status === "refunded",
        )?.id ?? null;
    }
    if (!paymentId) throw new Error("No captured payment found.");
    const remote = await fetchProviderPayment(paymentId);
    if (
      remote.order_id !== p.providerOrderId ||
      remote.amount !== Math.round(Number(p.amount) * 100) ||
      !["captured", "refunded"].includes(remote.status)
    )
      throw new Error(
        "Provider payment does not match a completed payment for this order.",
      );
    const refunded = remote.amount_refunded / 100;
    const status =
      refunded >= Number(p.amount)
        ? "REFUNDED"
        : refunded > 0
          ? "PARTIALLY_REFUNDED"
          : "PAID";
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id },
        data: {
          providerPaymentId: paymentId,
          status,
          refundedAmount: refunded,
          paidAt: p.paidAt ?? (remote.created_at?new Date(remote.created_at*1000):new Date()),
        },
      });
      const order = await tx.order.findUniqueOrThrow({
        where: { id: p.orderId },
      });
      await tx.order.update({
        where: { id: p.orderId },
        data: {
          paymentStatus: status,
          ...(order.status === "PENDING" && status === "PAID"
            ? { status: "CONFIRMED" }
            : {}),
        },
      });
      await audit(tx, actor, "payment.verified", id, { status, refunded });
    });
    revalidatePath("/admin", "layout");
    return {
      success:
        "Verified payment status synchronized. Stock is not changed by payment reconciliation.",
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Verification failed." };
  }
}
export async function requestRefund(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("payments");
  try {
    paymentHeaders();
    const data = z
      .object({
        id: z.string().min(1),
        amount: z.coerce.number().positive(),
        reason: z.string().min(3).max(300),
      })
      .parse(Object.fromEntries(form));
    const p = await prisma.payment.findUniqueOrThrow({
      where: { id: data.id },
    });
    if (
      p.provider !== "razorpay" ||
      !p.providerPaymentId ||
      !["PAID", "PARTIALLY_REFUNDED"].includes(p.status)
    )
      throw new Error("A captured Razorpay payment is required.");
    const remote = await fetchProviderPayment(p.providerPaymentId);
    if (
      remote.order_id !== p.providerOrderId ||
      remote.amount !== Math.round(Number(p.amount) * 100) ||
      remote.status !== "captured"
    )
      throw new Error("Payment verification failed.");
    if (Math.round(data.amount * 100) > remote.amount - remote.amount_refunded)
      throw new Error("Refund exceeds the unrefunded payment amount.");
    const refund = await prisma.$transaction(
      async (tx) => {
        if (
          await tx.refund.count({
            where: {
              paymentId: p.id,
              status: { in: ["REQUESTED", "PENDING", "UNKNOWN"] },
            },
          })
        )
          throw new Error(
            "A refund is already pending. Reconcile it before requesting another.",
          );
        const row = await tx.refund.create({
          data: {
            paymentId: p.id,
            amount: data.amount,
            reason: data.reason,
            actorEmail: actor.email,
          },
        });
        await audit(tx, actor, "refund.requested", row.id, {
          paymentId: p.id,
          amount: data.amount,
        });
        return row;
      },
      { isolationLevel: "Serializable" },
    );
    try {
      const res = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(p.providerPaymentId)}/refund`,
        {
          method: "POST",
          headers: { ...paymentHeaders(), "X-Refund-Idempotency": refund.id },
          body: JSON.stringify({
            amount: Math.round(data.amount * 100),
            receipt: refund.id,
            notes: { reason: data.reason },
          }),
        },
      );
      if (!res.ok) {
        await prisma.refund.update({
          where: { id: refund.id },
          data: { status: (res.status >= 500 || res.status===409 || res.status===429) ? "UNKNOWN" : "FAILED" },
        });
        throw new Error(
          "Provider did not confirm the refund. Review the refund record before retrying.",
        );
      }
      const result = z
        .object({
          id: z.string(),
          payment_id: z.string(),
          amount: z.number(),
          status: z.string(),
        })
        .parse(await res.json());
      if (
        result.payment_id !== p.providerPaymentId ||
        result.amount !== Math.round(data.amount * 100)
      )
        throw new Error(
          "Unexpected refund response. Reconcile with the provider.",
        );
      await prisma.refund.update({
        where: { id: refund.id },
        data: {
          providerRefundId: result.id,
          status: result.status.toUpperCase(),
        },
      });
    } catch (e) {
      await prisma.refund.updateMany({
        where: { id: refund.id, status: "REQUESTED" },
        data: { status: "UNKNOWN" },
      });
      throw e;
    }
    revalidatePath("/admin", "layout");
    return {
      success:
        "Refund submitted. Use Verify / sync to reconcile net revenue. Returned stock must be inspected and adjusted separately.",
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Refund failed." };
  }
}
export async function reconcileRefund(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("payments");
  try {
    const refund = await prisma.refund.findUniqueOrThrow({
      where: { id: String(form.get("id")) },
      include: { payment: true },
    });
    if (!refund.payment.providerPaymentId)
      throw new Error("Missing provider payment reference.");
    const r = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(refund.payment.providerPaymentId)}/refunds`,
      { headers: paymentHeaders(), cache: "no-store" },
    );
    if (!r.ok) throw new Error("Could not fetch refunds.");
    const data = z
      .object({
        items: z.array(
          z.object({
            id: z.string(),
            receipt: z.string().nullable(),
            amount: z.number(),
            status: z.string(),
          }),
        ),
      })
      .parse(await r.json());
    const found = data.items.find(
      (x) => x.id === refund.providerRefundId || x.receipt === refund.id,
    );
    if (!found)
      throw new Error(
        "Refund not found in provider response. Resolve with the payment provider before retrying.",
      );
    if (found.amount !== Math.round(Number(refund.amount) * 100))
      throw new Error("Refund amount mismatch.");
    await prisma.$transaction(async (tx) => {
      await tx.refund.update({
        where: { id: refund.id },
        data: {
          providerRefundId: found.id,
          status: found.status.toUpperCase(),
        },
      });
      await audit(tx, actor, "refund.reconciled", refund.id, {
        status: found.status,
      });
    });
    revalidatePath("/admin", "layout");
    return {
      success:
        "Refund reconciled. Sync the payment to update financial totals.",
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Reconciliation failed." };
  }
}
