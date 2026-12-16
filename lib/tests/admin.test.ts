import assert from "node:assert/strict";
import { test } from "node:test";
import { permitted, sections } from "../admin/permissions";
import { csvCell, dateRange } from "../admin/utils";
import { adjustStock, transitionOrder } from "../admin/operations";
import { PrismaClient } from "@prisma/client";
test("role permissions reject customer and restrict operational roles", () => {
  for (const s of sections) {
    assert.equal(permitted("CUSTOMER", s), false);
    assert.equal(permitted("SUPER_ADMIN", s), true);
  }
  assert.equal(permitted("INVENTORY_MANAGER", "products"), true);
  assert.equal(permitted("INVENTORY_MANAGER", "payments"), false);
  assert.equal(permitted("ORDER_MANAGER", "orders"), true);
  assert.equal(permitted("ORDER_MANAGER", "settings"), false);
  assert.equal(permitted("ORDER_MANAGER", "customers"), false);
});
test("CSV escapes spreadsheet formulas and embedded quotes", () => {
  assert.equal(csvCell("=1+1"), '"\'=1+1"');
  assert.equal(csvCell('a"b'), '"a""b"');
});
test("custom date ranges reject invalid and reversed ranges", () => {
  assert.throws(() =>
    dateRange({ range: "custom", from: "invalid", until: "2026-01-01" }),
  );
  assert.throws(() =>
    dateRange({ range: "custom", from: "2026-02-01", until: "2026-01-01" }),
  );
});
test(
  "database transactions: stock limits, payment gate, one-time cancellation restoration",
  { skip: !process.env.DATABASE_URL },
  async () => {
    const db = new PrismaClient();
    const actor = {
      id: "test-rollback",
      email: "test-rollback@example.invalid",
      role: "ADMIN" as const,
    };
    const marker = "rollback-" + crypto.randomUUID();
    try {
      await db.$transaction(
        async (tx) => {
          const category = await tx.category.create({
            data: { name: marker, slug: marker },
          });
          const brand = await tx.brand.create({
            data: { name: marker, slug: marker },
          });
          const product = await tx.product.create({
            data: {
              name: marker,
              slug: marker,
              description: "Rollback test",
              price: 100,
              categoryId: category.id,
              brandId: brand.id,
              inventory: { create: { quantity: 5, reserved: 1 } },
            },
          });
          await assert.rejects(() =>
            adjustStock(tx, actor, {
              productId: product.id,
              delta: -5,
              reason: "test",
            }),
          );
          await adjustStock(tx, actor, {
            productId: product.id,
            delta: 2,
            reason: "test",
          });
          assert.equal(
            (
              await tx.inventory.findUniqueOrThrow({
                where: { productId: product.id },
              })
            ).quantity,
            7,
          );
          const order = await tx.order.create({
            data: {
              orderNumber: marker,
              subtotal: 200,
              shipping: 0,
              total: 200,
              addressSnapshot: {},
              paymentMethod: "RAZORPAY",
              items: {
                create: {
                  productId: product.id,
                  nameSnapshot: marker,
                  quantity: 2,
                  unitPrice: 100,
                  detailsSnapshot: {},
                },
              },
            },
          });
          const change = {
            id: order.id,
            internalNotes: "",
            trackingNumber: "",
            shippingCarrier: "",
          };
          await assert.rejects(() =>
            transitionOrder(tx, actor, { ...change, status: "CONFIRMED" }),
          );
          await transitionOrder(tx, actor, { ...change, status: "CANCELLED" });
          await transitionOrder(tx, actor, { ...change, status: "CANCELLED" });
          assert.equal(
            (
              await tx.inventory.findUniqueOrThrow({
                where: { productId: product.id },
              })
            ).quantity,
            9,
          );
          assert.equal(
            await tx.orderHistory.count({ where: { orderId: order.id } }),
            1,
          );
          await assert.rejects(() =>
            transitionOrder(tx, actor, { ...change, status: "SHIPPED" }),
          );
          throw new Error("ROLLBACK_OK");
        },
        { timeout: 20000, isolationLevel: "Serializable" },
      );
    } catch (e) {
      assert.equal((e as Error).message, "ROLLBACK_OK");
    } finally {
      assert.equal(await db.product.count({ where: { slug: marker } }), 0);
      await db.$disconnect();
    }
  },
);
