import Link from "next/link";
import { ClipboardList, CircleCheck, Clock, CircleAlert } from "lucide-react";
import styles from "./receipt.module.css";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { supabaseServer } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function OrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id)) notFound();
  const auth = await supabaseServer();
  const {
    data: { user },
  } = auth ? await auth.auth.getUser() : { data: { user: null } };
  if (!user?.email || !process.env.DATABASE_URL) notFound();
  const account = await prisma.user.findUnique({
    where: { email: user.email },
  });
  if (!account) notFound();
  const order = await prisma.order.findFirst({
    where: { id, userId: account.id },
    include: { items: true },
  });
  if (!order) notFound();
  const money = (amount: unknown) =>
    Number(amount).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    });
  const cod = order.paymentMethod === "COD";
  const payment = order.paymentStatus;
  const pending = order.status === "PENDING";
  const cancelled = order.status === "CANCELLED";
  const waiting = !cod && (payment === "PENDING" || payment === "AUTHORIZED");
  const heading = cancelled
    ? "Order cancelled"
    : payment === "REFUNDED"
      ? "Payment refunded"
      : payment === "FAILED"
        ? "Payment failed"
        : payment === "PARTIALLY_REFUNDED"
          ? "Partially refunded"
          : waiting
            ? "Payment pending"
            : pending
              ? "Order received"
              : ((
                  {
                    CONFIRMED: "Order confirmed",
                    PROCESSING: "Order processing",
                    SHIPPED: "Order shipped",
                    DELIVERED: "Order delivered",
                  } as Record<string, string>
                )[order.status] ?? "Order details");
  const Icon =
    cancelled || payment === "FAILED"
      ? CircleAlert
      : waiting
        ? Clock
        : pending
          ? ClipboardList
          : CircleCheck;
  const message = cancelled
    ? "This order has been cancelled. Check the payment status below."
    : payment === "PAID"
      ? "Payment confirmed. Your receipt is saved in My orders."
      : waiting
        ? "Your order is saved, but payment has not been confirmed. Check My orders before trying again."
        : cod && payment === "PENDING" && order.status !== "DELIVERED"
          ? "Cash on delivery. No online payment is due."
          : "Check your order and payment status below.";
  return (
    <div className={"shell " + styles.receipt}>
      <Link href="/account/orders">← My orders</Link>
      <section className={styles.head}>
        <Icon size={36} />
        <h1>{heading}</h1>
        <p>{message}</p>
        {pending && cod && (
          <p>
            Awaiting store confirmation. You can return to this order from your
            account.
          </p>
        )}
      </section>
      <section className={styles.paper}>
        <div className={styles.row}>
          <strong>{order.orderNumber}</strong>
          <time dateTime={order.createdAt.toISOString()}>
            {order.createdAt.toLocaleDateString("en-IN", {
              dateStyle: "medium",
              timeZone: "Asia/Kolkata",
            })}
          </time>
        </div>
        <dl>
          {[
            ["Order status", order.status],
            ["Payment method", cod ? "Cash on delivery" : "Razorpay"],
            ["Payment status", payment.replaceAll("_", " ")],
          ].map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <h2>Order summary</h2>
        {order.items.map((item) => (
          <div key={item.id} className={styles.row}>
            <span>
              {item.nameSnapshot}
              <small>
                {item.quantity} × {money(item.unitPrice)}
              </small>
            </span>
            <strong>{money(Number(item.unitPrice) * item.quantity)}</strong>
          </div>
        ))}
        <div className={styles.row}>
          Subtotal<span>{money(order.subtotal)}</span>
        </div>
        {Number(order.discount) > 0 && (
          <div className={styles.row}>
            Discount<span>−{money(order.discount)}</span>
          </div>
        )}
        <div className={styles.row}>
          Shipping<span>{money(order.shipping)}</span>
        </div>
        <div className={styles.row}>
          Tax<span>{money(order.tax)}</span>
        </div>
        <div className={styles.row}>
          <strong>Total</strong>
          <strong>{money(order.total)}</strong>
        </div>
        <nav>
          <Link href="/account/orders">View order history</Link>
          <Link href="/shop">Continue shopping →</Link>
        </nav>
      </section>
    </div>
  );
}
