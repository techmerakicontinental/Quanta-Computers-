"use server";
import { z } from "zod";
import { Prisma, OrderStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "./auth";
import { audit } from "./utils";
import { adjustStock, transitionOrder } from "./operations";
import type { ActionResult } from "@/components/admin/forms";
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const bool = (f: FormData, k: string) => f.get(k) === "on";
const optionalDate = (s: string) => (s ? new Date(s) : null);
const slug = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const url = z
  .string()
  .max(2000)
  .refine((v) => !v || v.startsWith("https://"), "Use an HTTPS image URL");
function failure(e: unknown): ActionResult {
  if (e instanceof z.ZodError)
    return {
      error: e.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    };
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002")
      return { error: "A record with that SKU, slug, or code already exists." };
    if (e.code === "P2003")
      return {
        error:
          "This record is in use. Reassign related records or deactivate it.",
      };
    if (e.code === "P2034")
      return { error: "Another change occurred. Refresh and retry." };
  }
  return { error: e instanceof Error ? e.message : "Unable to save." };
}
function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}
export async function saveProduct(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("products");
  try {
    const p = z
      .object({
        name: z.string().min(2).max(180),
        slug,
        sku: z.string().min(1).max(80),
        description: z.string().min(5).max(20000),
        shortDescription: z.string().max(400),
        price: z.coerce.number().min(0).max(99999999),
        compareAt: z.coerce.number().min(0).max(99999999).nullable(),
        taxRate: z.coerce.number().min(0).max(100),
        categoryId: z.string().min(1),
        brandId: z.string().min(1),
        quantity: z.coerce.number().int().min(0).max(1000000),
        lowStockThreshold: z.coerce.number().int().min(0).max(1000000),
      })
      .parse({
        ...Object.fromEntries(form),
        compareAt: text(form, "compareAt") || null,
      });
    const specifications = z
      .array(
        z.object({
          key: z.string().min(1).max(80),
          value: z.string().min(1).max(1500),
        }),
      )
      .max(100)
      .parse(
        text(form, "specifications")
          .split("\n")
          .filter(Boolean)
          .map((line) => {
            const i = line.indexOf("=");
            return {
              key: line.slice(0, i).trim(),
              value: line.slice(i + 1).trim(),
            };
          }),
      );
    if (
      new Set(specifications.map((s) => s.key)).size !== specifications.length
    )
      throw new Error("Specification keys must be unique.");
    const images = z
      .array(url.refine((v) => !!v))
      .max(12)
      .parse(
        text(form, "images")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      );
    const id = text(form, "id");
    const { quantity, lowStockThreshold, ...basic } = p;
    const data = {
      ...basic,
      isPublished: bool(form, "isPublished"),
      isSample: bool(form, "isSample"),
      featured: bool(form, "featured"),
      bestSeller: bool(form, "bestSeller"),
      newArrival: bool(form, "newArrival"),
      allowBackorder: false,
    };
    const product = await prisma.$transaction(
      async (tx) => {
        const before = id
          ? await tx.product.findUniqueOrThrow({
              where: { id },
              include: { inventory: true },
            })
          : null;
        if (before && String(before.inventory?.quantity ?? 0) !== text(form,'originalQuantity')) throw new Error('Stock changed since you opened this product. Refresh before saving.');
        if (before?.inventory && quantity < before.inventory.reserved)
          throw new Error("Stock cannot be lower than reserved stock.");
        const item = id
          ? await tx.product.update({ where: { id }, data })
          : await tx.product.create({ data });
        await tx.inventory.upsert({
          where: { productId: item.id },
          create: { productId: item.id, quantity, lowStockThreshold },
          update: { quantity, lowStockThreshold },
        });
        await tx.productSpecification.deleteMany({
          where: { productId: item.id },
        });
        await tx.productSpecification.createMany({
          data: specifications.map((s) => ({ ...s, productId: item.id })),
        });
        await tx.productImage.deleteMany({ where: { productId: item.id } });
        await tx.productImage.createMany({
          data: images.map((url, position) => ({
            productId: item.id,
            url,
            position,
            alt: p.name,
          })),
        });
        const delta = quantity - (before?.inventory?.quantity ?? 0);
        if (delta)
          await tx.inventoryMovement.create({
            data: {
              productId: item.id,
              delta,
              reason: "Product form stock update",
              actorEmail: actor.email,
            },
          });
        await audit(
          tx,
          actor,
          id ? "product.updated" : "product.created",
          item.id,
          { name: p.name, quantity },
        );
        return item;
      },
      { isolationLevel: "Serializable" },
    );
    refresh();
    return {
      success: "Product saved.",
      redirect: "/admin/products/" + product.id,
    };
  } catch (e) {
    return failure(e);
  }
}
export async function productAction(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("products");
  try {
    const ids = z
      .array(z.string().min(1))
      .min(1)
      .max(100)
      .parse(form.getAll("id"));
    const op = z
      .enum(["publish", "unpublish", "delete"])
      .parse(form.get("operation"));
    await prisma.$transaction(async (tx) => {
      if (op === "delete") {
        const referenced = await tx.product.count({
          where: {
            id: { in: ids },
            OR: [{ orderItems: { some: {} } }, { buildItems: { some: {} } }],
          },
        });
        if (referenced)
          throw new Error(
            "Products used in orders or saved builds cannot be deleted. Unpublish instead.",
          );
        await tx.product.deleteMany({ where: { id: { in: ids } } });
      } else
        await tx.product.updateMany({
          where: { id: { in: ids } },
          data: { isPublished: op === "publish" },
        });
      await audit(tx, actor, "products." + op, ids.join(","), { ids });
    });
    refresh();
    return { success: "Products updated." };
  } catch (e) {
    return failure(e);
  }
}
export async function saveTaxonomy(form: FormData): Promise<ActionResult> {
  const kind = z.enum(["categories", "brands"]).parse(form.get("kind"));
  const actor = await requireAdmin(kind);
  try {
    const id = text(form, "id");
    const data = z
      .object({
        name: z.string().min(1).max(100),
        slug,
        description: z.string().max(2000),
        imageUrl: url,
      })
      .parse(Object.fromEntries(form));
    await prisma.$transaction(async (tx) => {
      let record;
      if (kind === "categories") {
        const componentKey = z
          .enum([
            "",
            "CPU",
            "Motherboard",
            "GPU",
            "RAM",
            "Storage",
            "PSU",
            "Case",
            "Cooler",
            "Fans",
            "OS",
            "Monitor",
            "Keyboard",
            "Mouse",
            "Headset",
            "Prebuilt",
          ])
          .parse(text(form, "componentKey"));
        const values = {
          ...data,
          componentKey: componentKey || null,
          active: bool(form, "active"),
        };
        record = id
          ? await tx.category.update({ where: { id }, data: values })
          : await tx.category.create({ data: values });
      } else
        record = id
          ? await tx.brand.update({ where: { id }, data })
          : await tx.brand.create({ data });
      await audit(tx, actor, kind + ".saved", record.id, { name: data.name });
    });
    refresh();
    return { success: "Saved." };
  } catch (e) {
    return failure(e);
  }
}
export async function deleteTaxonomy(form: FormData): Promise<ActionResult> {
  const kind = z.enum(["categories", "brands"]).parse(form.get("kind"));
  const actor = await requireAdmin(kind);
  try {
    const id = text(form, "id");
    await prisma.$transaction(async (tx) => {
      const count = await tx.product.count({
        where: kind === "categories" ? { categoryId: id } : { brandId: id },
      });
      if (count)
        throw new Error("Reassign all products before deleting this record.");
      if (kind === "categories") await tx.category.delete({ where: { id } });
      else await tx.brand.delete({ where: { id } });
      await audit(tx, actor, kind + ".deleted", id);
    });
    refresh();
    return { success: "Deleted." };
  } catch (e) {
    return failure(e);
  }
}
export async function adjustInventory(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("inventory");
  try {
    const p = z
      .object({
        productId: z.string().min(1),
        delta: z.coerce.number().int().min(-1000000).max(1000000),
        reason: z.string().min(3).max(500),
      })
      .parse(Object.fromEntries(form));
    await prisma.$transaction((tx) => adjustStock(tx, actor, p), {
      isolationLevel: "Serializable",
    });
    refresh();
    return { success: "Stock adjusted." };
  } catch (e) {
    return failure(e);
  }
}
export async function updateOrder(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("orders");
  try {
    const p = z
      .object({
        id: z.string().min(1),
        status: z.nativeEnum(OrderStatus),
        internalNotes: z.string().max(10000),
        trackingNumber: z.string().max(150),
        shippingCarrier: z.string().max(150),
      })
      .parse(Object.fromEntries(form));
    await prisma.$transaction((tx) => transitionOrder(tx, actor, p), {
      isolationLevel: "Serializable",
    });
    refresh();
    return {
      success:
        "Order updated. Cancellation does not automatically refund online payments.",
    };
  } catch (e) {
    return failure(e);
  }
}
export async function collectCOD(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("payments");
  try {
    await prisma.$transaction(
      async (tx) => {
        const order = await tx.order.findUniqueOrThrow({
          where: { id: text(form, "id") },
        });
        if (
          order.paymentMethod !== "COD" ||
          order.status !== "DELIVERED" ||
          order.paymentStatus === "PAID"
        )
          throw new Error(
            "Only delivered, unpaid COD orders can be recorded as collected.",
          );
        await tx.payment.create({
          data: {
            orderId: order.id,
            provider: "cod",
            amount: order.total,
            status: "PAID",
            paidAt: new Date(),
          },
        });
        await tx.order.update({
          where: { id: order.id },
          data: { paymentStatus: "PAID" },
        });
        await audit(tx, actor, "payment.cod_collected", order.id, {
          amount: String(order.total),
        });
      },
      { isolationLevel: "Serializable" },
    );
    refresh();
    return { success: "Cash collection recorded." };
  } catch (e) {
    return failure(e);
  }
}
export async function setCustomerStatus(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("customers");
  try {
    const id = text(form, "id");
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUniqueOrThrow({ where: { id } });
      if (user.role !== "CUSTOMER" || user.email === actor.email)
        throw new Error(
          "Admin accounts cannot be disabled through customer management.",
        );
      await tx.user.update({
        where: { id },
        data: { disabled: text(form, "disabled") === "true" },
      });
      await audit(tx, actor, "customer.status", id, {
        disabled: text(form, "disabled") === "true",
      });
    });
    refresh();
    return { success: "Customer access updated." };
  } catch (e) {
    return failure(e);
  }
}
export async function saveCoupon(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("coupons");
  try {
    const data = z
      .object({
        code: z
          .string()
          .min(3)
          .max(40)
          .regex(/^[A-Z0-9_-]+$/),
        discountType: z.enum(["PERCENTAGE", "FIXED"]),
        value: z.coerce.number().positive().max(99999999),
        minOrder: z.coerce.number().min(0),
        maxDiscount: z.coerce.number().positive().nullable(),
        maxUses: z.coerce.number().int().positive().nullable(),
        perCustomerLimit: z.coerce.number().int().positive().nullable(),
      })
      .parse({
        ...Object.fromEntries(form),
        code: text(form, "code").toUpperCase(),
        maxDiscount: text(form, "maxDiscount") || null,
        maxUses: text(form, "maxUses") || null,
        perCustomerLimit: text(form, "perCustomerLimit") || null,
      });
    if (data.discountType === "PERCENTAGE" && data.value > 100)
      throw new Error("Percentage must be 100 or less.");
    const startsAt = optionalDate(text(form, "startsAt")),
      expiresAt = optionalDate(text(form, "expiresAt"));
    if (startsAt && expiresAt && startsAt >= expiresAt)
      throw new Error("Expiry must be after start.");
    const id = text(form, "id");
    await prisma.$transaction(async (tx) => {
      const values = {
        ...data,
        startsAt,
        expiresAt,
        active: bool(form, "active"),
      };
      const row = id
        ? await tx.coupon.update({ where: { id }, data: values })
        : await tx.coupon.create({ data: values });
      await audit(tx, actor, "coupon.saved", row.id, { code: data.code });
    });
    refresh();
    return { success: "Coupon saved." };
  } catch (e) {
    return failure(e);
  }
}
export async function moderateReview(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("reviews");
  try {
    const id = text(form, "id");
    const op = z
      .enum(["approve", "reject", "delete"])
      .parse(form.get("operation"));
    await prisma.$transaction(async (tx) => {
      if (op === "delete") await tx.review.delete({ where: { id } });
      else
        await tx.review.update({
          where: { id },
          data: { approved: op === "approve" },
        });
      await audit(tx, actor, "review." + op, id);
    });
    refresh();
    return { success: "Review updated." };
  } catch (e) {
    return failure(e);
  }
}
export async function saveBanner(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("banners");
  try {
    const data = z
      .object({
        title: z.string().min(1).max(180),
        subtitle: z.string().max(500),
        imageUrl: url,
        mobileImageUrl: url,
        buttonText: z.string().max(80),
        href: z
          .string()
          .max(2000)
          .refine(
            (v) => !v || /^\/(?!\/)/.test(v) || v.startsWith("https://"),
            "Use a local path or HTTPS URL",
          ),
        position: z.coerce.number().int().min(0).max(10000),
      })
      .parse(Object.fromEntries(form));
    const startsAt = optionalDate(text(form, "startsAt")),
      endsAt = optionalDate(text(form, "endsAt"));
    if (startsAt && endsAt && startsAt >= endsAt)
      throw new Error("End must follow start.");
    await prisma.$transaction(async (tx) => {
      const id = text(form, "id");
      const values = {
        ...data,
        startsAt,
        endsAt,
        active: bool(form, "active"),
      };
      const row = id
        ? await tx.banner.update({ where: { id }, data: values })
        : await tx.banner.create({ data: values });
      await audit(tx, actor, "banner.saved", row.id, { title: data.title });
    });
    refresh();
    return { success: "Banner saved." };
  } catch (e) {
    return failure(e);
  }
}
export async function deleteMarketing(form: FormData): Promise<ActionResult> {
  const kind = z.enum(["coupons", "banners"]).parse(form.get("kind"));
  const actor = await requireAdmin(kind);
  try {
    const id = text(form, "id");
    await prisma.$transaction(async (tx) => {
      if (kind === "coupons") {
        if (await tx.order.count({ where: { couponId: id } }))
          throw new Error("Used coupons must be deactivated, not deleted.");
        await tx.coupon.delete({ where: { id } });
      } else await tx.banner.delete({ where: { id } });
      await audit(tx, actor, kind + ".deleted", id);
    });
    refresh();
    return { success: "Deleted." };
  } catch (e) {
    return failure(e);
  }
}
export async function saveSettings(form: FormData): Promise<ActionResult> {
  const actor = await requireAdmin("settings");
  try {
    const data = z
      .object({
        name: z.string().min(1).max(100),
        email: z.string().email(),
        phone: z.string().max(30),
        address: z.string().max(1000),
        businessInfo: z.string().max(3000),
        logoUrl: url,
        shippingCharge: z.coerce.number().min(0).max(100000),
        freeShippingThreshold: z.coerce.number().min(0).max(99999999),
        taxRate: z.coerce.number().min(0).max(100),
        gstNumber: z.string().max(30),
      })
      .parse(Object.fromEntries(form));
    await prisma.$transaction(async (tx) => {
      const values = {
        ...data,
        codEnabled: bool(form, "codEnabled"),
        orderNotifications: bool(form, "orderNotifications"),
        lowStockNotifications: bool(form, "lowStockNotifications"),
        emailNotifications: bool(form, "emailNotifications"),
      };
      await tx.storeSettings.upsert({
        where: { id: "store" },
        create: { id: "store", ...values },
        update: values,
      });
      await audit(tx, actor, "settings.updated", "store", { name: data.name });
    });
    refresh();
    return { success: "Store settings saved." };
  } catch (e) {
    return failure(e);
  }
}
