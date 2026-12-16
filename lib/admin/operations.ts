import type { Prisma, OrderStatus } from "@prisma/client";
import { audit, orderTransitions, type Actor } from "./utils";
export async function adjustStock(
  tx: Prisma.TransactionClient,
  actor: Actor,
  p: { productId: string; delta: number; reason: string },
) {
  const stock = await tx.inventory.findUniqueOrThrow({
    where: { productId: p.productId },
  });
  if (!Number.isInteger(p.delta) || stock.quantity + p.delta < stock.reserved)
    throw new Error("Adjustment would make available stock negative.");
  await tx.inventory.update({
    where: { id: stock.id },
    data: { quantity: { increment: p.delta } },
  });
  await tx.inventoryMovement.create({
    data: { ...p, actorEmail: actor.email },
  });
  await audit(tx, actor, "inventory.adjusted", p.productId, {
    delta: p.delta,
    reason: p.reason,
  });
}
export async function transitionOrder(
  tx: Prisma.TransactionClient,
  actor: Actor,
  p: {
    id: string;
    status: OrderStatus;
    internalNotes: string;
    trackingNumber: string;
    shippingCarrier: string;
  },
) {
  const order = await tx.order.findUniqueOrThrow({
    where: { id: p.id },
    include: { items: true },
  });
  if (
    p.status !== order.status &&
    !orderTransitions[order.status].includes(p.status)
  )
    throw new Error("This status transition is not allowed.");
  if (
    ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(p.status) &&
    order.paymentMethod === "RAZORPAY" &&
    order.paymentStatus !== "PAID"
  )
    throw new Error("Online payment must be verified before fulfillment.");
  if (p.status === "SHIPPED" && (!p.trackingNumber || !p.shippingCarrier))
    throw new Error("Tracking number and carrier are required.");
  if (
    p.status === "CANCELLED" &&
    order.status !== "CANCELLED" &&
    !order.stockRestored
  ) {
    for (const item of order.items)
      if (item.productId) {
        await tx.inventory.update({
          where: { productId: item.productId },
          data: { quantity: { increment: item.quantity } },
        });
        await tx.inventoryMovement.create({
          data: {
            productId: item.productId,
            delta: item.quantity,
            reason: "Order cancelled",
            orderId: order.id,
            actorEmail: actor.email,
          },
        });
      }
  }
  await tx.order.update({
    where: { id: p.id },
    data: {
      ...p,
      stockRestored: order.stockRestored || p.status === "CANCELLED",
    },
  });
  if (p.status !== order.status)
    await tx.orderHistory.create({
      data: {
        orderId: order.id,
        status: p.status,
        actorEmail: actor.email,
        note: "Status updated by administrator",
      },
    });
  await audit(tx, actor, "order.updated", order.id, {
    from: order.status,
    to: p.status,
    trackingNumber: p.trackingNumber,
  });
}
