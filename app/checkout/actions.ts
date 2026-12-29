"use server";
import { z } from "zod";
import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";
import { supabaseServer } from "@/lib/supabase/server";
import { getStoreSettings } from "@/lib/settings";
import { fetchProviderPayment, paymentHeaders } from "@/lib/admin/provider";
const inputSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(100),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1)
    .max(30)
    .refine(
      (items) => new Set(items.map((i) => i.productId)).size === items.length,
    ),
  name: z.string().trim().min(2).max(120),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  line1: z.string().trim().min(5).max(180),
  line2: z.string().trim().max(180).optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().regex(/^[1-9]\d{5}$/),
  method: z.enum(["COD", "RAZORPAY"]),
  coupon: z.string().trim().max(40).optional(),
});
async function customer() {
  const auth = await supabaseServer();
  const user = auth ? (await auth.auth.getUser()).data.user : null;
  if (!user?.email) return null;
  const saved = await prisma.user.upsert({
    where: { email: user.email },
    update: {},
    create: {
      email: user.email,
      name:
        typeof user.user_metadata?.name === "string"
          ? user.user_metadata.name
          : null,
    },
  });
  return saved.disabled ? null : saved;
}
const paise = (n: unknown) => Math.round(Number(n) * 100);
export async function createCheckout(raw: unknown) {
  const parsed = inputSchema.safeParse(raw);
  if (!parsed.success)
    return { error: "Check your shipping information and cart quantities." };
  const user = await customer();
  if (!user)
    return { error: "Sign in with an active account before ordering." };
  const input = parsed.data;
  const settings = await getStoreSettings();
  if (input.method === "COD" && !settings.codEnabled)
    return { error: "Cash on Delivery is currently unavailable." };
  if (
    input.method === "RAZORPAY" &&
    (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)
  )
    return { error: "Razorpay is not configured." };
  try {
    const order = await prisma.$transaction(
      async (tx) => {
        const ids = input.items.map((i) => i.productId);
        const products = await tx.product.findMany({
          where: {
            id: { in: ids },
            isPublished: true,
            category: { active: true },
          },
          include: {
            inventory: true,
            category: true,
            brand: true,
            specifications: true,
            images: { orderBy: { position: "asc" }, take: 1 },
          },
        });
        if (products.length !== ids.length || products.some((p) => p.isSample))
          throw new Error("One or more products are unavailable for sale.");
        const byId = new Map(products.map((p) => [p.id, p]));
        const subtotal = input.items.reduce(
          (sum, i) => sum + paise(byId.get(i.productId)!.price) * i.quantity,
          0,
        );
        let discount = 0;
        let couponId: string | undefined;
        if (input.coupon) {
          const c = await tx.coupon.findUnique({
            where: { code: input.coupon.toUpperCase() },
          });
          const now = new Date();
          if (
            !c ||
            !c.active ||
            (c.startsAt && c.startsAt > now) ||
            (c.expiresAt && c.expiresAt < now) ||
            subtotal < paise(c.minOrder ?? 0) ||
            (c.maxUses !== null && c.usedCount >= c.maxUses)
          )
            throw new Error(
              "Coupon is invalid, expired, exhausted, or below its minimum order.",
            );
          if (
            c.perCustomerLimit &&
            (await tx.order.count({
              where: { couponId: c.id, userId: user.id },
            })) >= c.perCustomerLimit
          )
            throw new Error("You have reached this coupon’s usage limit.");
          discount =
            c.discountType === "PERCENTAGE"
              ? Math.round((subtotal * Number(c.value)) / 100)
              : paise(c.value);
          discount = Math.min(
            subtotal,
            discount,
            c.maxDiscount ? paise(c.maxDiscount) : subtotal,
          );
          couponId = c.id;
          await tx.coupon.update({
            where: { id: c.id },
            data: { usedCount: { increment: 1 } },
          });
        }
        const shipping =
          subtotal - discount >= paise(settings.freeShippingThreshold)
            ? 0
            : paise(settings.shippingCharge);
        const tax = input.items.reduce((sum, i) => {
          const p = byId.get(i.productId)!;
          const net =
            paise(p.price) *
            i.quantity *
            (subtotal ? 1 - discount / subtotal : 1);
          return (
            sum +
            Math.round(
              (net * (Number(p.taxRate) || Number(settings.taxRate))) / 100,
            )
          );
        }, 0);
        const total = subtotal - discount + shipping + tax;
        for (const item of input.items) {
          const p = byId.get(item.productId)!;
          if (
            !p.inventory ||
            p.inventory.quantity - p.inventory.reserved < item.quantity
          )
            throw new Error("Insufficient stock. Please review your cart.");
          await tx.inventory.update({
            where: { productId: p.id },
            data: { quantity: { decrement: item.quantity } },
          });
        }
        const created = await tx.order.create({
          data: {
            orderNumber: `QC-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
            userId: user.id,
            subtotal: subtotal / 100,
            shipping: shipping / 100,
            discount: discount / 100,
            tax: tax / 100,
            total: total / 100,
            couponId,
            addressSnapshot: {
              recipient: input.name,
              phone: input.phone,
              line1: input.line1,
              line2: input.line2 ?? "",
              city: input.city,
              state: input.state,
              postalCode: input.postalCode,
              country: "India",
            },
            paymentMethod: input.method,
            history: {
              create: {
                status: "PENDING",
                actorEmail: user.email,
                note: "Order placed",
              },
            },
            items: {
              create: input.items.map((i) => {
                const p = byId.get(i.productId)!;
                return {
                  productId: p.id,
                  nameSnapshot: p.name,
                  skuSnapshot: p.sku,
                  quantity: i.quantity,
                  unitPrice: p.price,
                  detailsSnapshot: {
                    image: p.images[0]?.url ?? "",
                    brand: p.brand.name,
                    category: p.category.name,
                    specifications: p.specifications.map((s) => ({
                      key: s.key,
                      value: s.value,
                    })),
                  },
                };
              }),
            },
          },
        });
        for (const i of input.items)
          await tx.inventoryMovement.create({
            data: {
              productId: i.productId,
              delta: -i.quantity,
              reason: "Order placed",
              orderId: created.id,
              actorEmail: user.email,
            },
          });
        return created;
      },
      { isolationLevel: "Serializable" },
    );
    let providerOrderId: string | undefined;
    if (input.method === "RAZORPAY") {
      try {
        const response = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: paymentHeaders(),
          body: JSON.stringify({
            amount: paise(order.total),
            currency: "INR",
            receipt: order.id,
          }),
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Provider unavailable");
        const body = z.object({ id: z.string() }).parse(await response.json());
        providerOrderId = body.id;
        await prisma.payment.create({
          data: {
            orderId: order.id,
            provider: "razorpay",
            providerOrderId,
            amount: order.total,
          },
        });
      } catch {
        await prisma.$transaction(
          async (tx) => {
            const current = await tx.order.findUniqueOrThrow({
              where: { id: order.id },
              include: { items: true },
            });
            if (!current.stockRestored) {
              for (const i of current.items)
                if (i.productId) {
                  await tx.inventory.update({
                    where: { productId: i.productId },
                    data: { quantity: { increment: i.quantity } },
                  });
                  await tx.inventoryMovement.create({
                    data: {
                      productId: i.productId,
                      delta: i.quantity,
                      orderId: order.id,
                      actorEmail: "system",
                      reason: "Payment initialization failed",
                    },
                  });
                }
              await tx.order.update({
                where: { id: order.id },
                data: {
                  status: "CANCELLED",
                  stockRestored: true,
                  paymentStatus: "FAILED",
                },
              });
            }
          },
          { isolationLevel: "Serializable" },
        );
        return {
          error:
            "Payment could not be initialized. Stock has been restored; no payment was confirmed.",
        };
      }
    }
    return {
      orderId: order.id,
      providerOrderId,
      keyId: process.env.RAZORPAY_KEY_ID ?? null,
      amount: paise(order.total),
      currency: "INR",
      method: input.method,
    };
  } catch (e) {
    return {
      error:
        e instanceof Error && /^(Coupon |You have reached|Insufficient stock|One or more products)/.test(e.message)
          ? e.message
          : "Stock or prices changed. Refresh your cart and retry.",
    };
  }
}
export async function verifyRazorpayPayment(raw: unknown) {
  const parsed = z
    .object({
      orderId: z.string().min(1).max(100),
      providerOrderId: z.string().min(1).max(100),
      paymentId: z.string().min(1).max(100),
      signature: z.string().regex(/^[a-f\d]{64}$/i),
    })
    .safeParse(raw);
  if (!parsed.success) return { error: "Invalid payment details." };
  const user = await customer();
  if (!user) return { error: "Sign in to verify payment." };
  const d = parsed.data;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return { error: "Payment verification is unavailable." };
  const payment = await prisma.payment.findFirst({
    where: {
      orderId: d.orderId,
      providerOrderId: d.providerOrderId,
      order: { userId: user.id },
    },
  });
  if (!payment) return { error: "Payment not found." };
  const expected = createHmac("sha256", secret)
    .update(`${d.providerOrderId}|${d.paymentId}`)
    .digest();
  if (!timingSafeEqual(expected, Buffer.from(d.signature, "hex")))
    return { error: "Invalid payment signature." };
  try {
    const remote = await fetchProviderPayment(d.paymentId);
    if (
      remote.order_id !== d.providerOrderId ||
      remote.amount !== paise(payment.amount) ||
      remote.status !== "captured" ||
      remote.amount_refunded > 0
    )
      return { error: "A matching captured payment has not been confirmed." };
    await prisma.$transaction(async (tx) => {
      const current = await tx.order.findUniqueOrThrow({
        where: { id: d.orderId },
      });
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          providerPaymentId: d.paymentId,
          status: "PAID",
          paidAt: new Date(),
        },
      });
      await tx.order.update({
        where: { id: d.orderId },
        data: {
          paymentStatus: "PAID",
          ...(current.status === "PENDING" ? { status: "CONFIRMED" } : {}),
        },
      });
      if (current.status === "PENDING")
        await tx.orderHistory.create({
          data: {
            orderId: d.orderId,
            status: "CONFIRMED",
            actorEmail: "payment-provider",
            note: "Captured payment verified",
          },
        });
    });
    return { success: true, orderId: d.orderId };
  } catch {
    return { error: "Unable to verify the payment provider response." };
  }
}
