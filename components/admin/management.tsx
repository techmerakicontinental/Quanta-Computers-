import {requireAdmin} from "@/lib/admin/auth";
import {RoleForm} from "./role-form";
import Link from "next/link";
import { prisma } from "@/lib/db";
import {
  saveTaxonomy,
  deleteTaxonomy,
  saveCoupon,
  deleteMarketing,
  saveBanner,
  saveSettings,
} from "@/lib/admin/actions";
import { ActionForm, ImageUploader } from "./forms";
import {
  Field,
  Toggle,
  Empty,
  DataTable,
  DateRangeFilter,
  AnalyticsChart,
} from "./ui";
import { dashboard, type Query } from "@/lib/admin/data";
import { money } from "@/lib/catalog";
export async function Taxonomies({ kind }: { kind: "categories" | "brands" }) {
  const rows =
    kind === "categories"
      ? await prisma.category.findMany({
          include: { _count: { select: { products: true } } },
          orderBy: { name: "asc" },
        })
      : await prisma.brand.findMany({
          include: { _count: { select: { products: true } } },
          orderBy: { name: "asc" },
        });
  return (
    <>
      <p>
        Existing products must be reassigned before a category or brand can be
        deleted.
      </p>
      <div className="admin-grid">
        {[null, ...rows].map((r) => (
          <div key={r?.id ?? "new"}>
            <ActionForm action={saveTaxonomy}>
              <h2>{r?.name ?? "Add " + kind.slice(0, -1)}</h2>
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="id" value={r?.id ?? ""} />
              <Field name="name" value={r?.name} required />
              <Field name="slug" value={r?.slug} required />
              <label>
                Description
                <textarea
                  name="description"
                  defaultValue={r?.description ?? ""}
                />
              </label>
              <ImageUploader
                name="imageUrl"
                initial={r?.imageUrl ?? ""}
                multiple={false}
              />
              {kind === "categories" && (
                <>
                  <Toggle
                    name="active"
                    label="Active"
                    checked={r && "active" in r ? Boolean(r.active) : true}
                  />
                  <label>
                    PC builder component type
                    <select
                      name="componentKey"
                      defaultValue={
                        r && "componentKey" in r
                          ? String(r.componentKey ?? "")
                          : ""
                      }
                    >
                      <option value="">Not a builder component</option>
                      {[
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
                      ].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <button>Save</button>
              {r && (
                <Link
                  href={
                    "/admin/products?" +
                    (kind === "categories" ? "category" : "brand") +
                    "=" +
                    r.id
                  }
                >
                  {r._count.products} products →
                </Link>
              )}
            </ActionForm>
            {r && (
              <ActionForm
                action={deleteTaxonomy}
                confirm="Delete this record? This cannot be undone."
              >
                <input name="kind" type="hidden" value={kind} />
                <input name="id" type="hidden" value={r.id} />
                <button>Delete {kind.slice(0, -1)}</button>
              </ActionForm>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
export async function Coupons() {
  const rows = await prisma.coupon.findMany({
    include: { orders: { select: { id: true, orderNumber: true } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="admin-grid">
      {[null, ...rows].map((r) => (
        <div key={r?.id ?? "new"}>
          <ActionForm action={saveCoupon}>
            <h2>{r?.code ?? "New coupon"}</h2>
            <input name="id" type="hidden" value={r?.id ?? ""} />
            <Field name="code" value={r?.code} required />
            <label>
              Discount type
              <select
                name="discountType"
                defaultValue={r?.discountType ?? "PERCENTAGE"}
              >
                <option>PERCENTAGE</option>
                <option>FIXED</option>
              </select>
            </label>
            <Field
              name="value"
              label="Value"
              type="number"
              value={Number(r?.value ?? 0)}
              required
            />
            <Field
              name="minOrder"
              label="Minimum order (INR)"
              type="number"
              value={Number(r?.minOrder ?? 0)}
            />
            <Field
              name="maxDiscount"
              label="Maximum discount (optional)"
              type="number"
              value={r?.maxDiscount ? Number(r.maxDiscount) : ""}
            />
            <Field
              name="maxUses"
              label="Total usage limit (optional)"
              type="number"
              value={r?.maxUses ?? ""}
            />
            <Field
              name="perCustomerLimit"
              label="Per-customer usage limit (optional)"
              type="number"
              value={r?.perCustomerLimit ?? ""}
            />
            <Field
              name="startsAt"
              label="Starts (UTC)"
              type="datetime-local"
              value={r?.startsAt?.toISOString().slice(0, 16) ?? ""}
            />
            <Field
              name="expiresAt"
              label="Expires (UTC)"
              type="datetime-local"
              value={r?.expiresAt?.toISOString().slice(0, 16) ?? ""}
            />
            <Toggle name="active" label="Active" checked={r?.active ?? true} />
            <button>Save coupon</button>
            <p>Used {r?.usedCount ?? 0} times</p>
            {r?.orders.map((o) => (
              <Link key={o.id} href={"/admin/orders/" + o.id}>
                {o.orderNumber}
              </Link>
            ))}
          </ActionForm>
          {r && (
            <ActionForm
              action={deleteMarketing}
              confirm="Delete unused coupon?"
            >
              <input type="hidden" name="kind" value="coupons" />
              <input type="hidden" name="id" value={r.id} />
              <button>Delete coupon</button>
            </ActionForm>
          )}
        </div>
      ))}
    </div>
  );
}
export async function Banners() {
  const rows = await prisma.banner.findMany({ orderBy: { position: "asc" } });
  return (
    <div className="admin-grid">
      {[null, ...rows].map((r) => (
        <div key={r?.id ?? "new"}>
          <ActionForm action={saveBanner}>
            <h2>{r?.title ?? "New homepage banner"}</h2>
            <input type="hidden" name="id" value={r?.id ?? ""} />
            <Field name="title" label="Heading" value={r?.title} required />
            <Field
              name="subtitle"
              label="Description"
              value={r?.subtitle ?? ""}
            />
            <ImageUploader
              name="imageUrl"
              initial={r?.imageUrl ?? ""}
              multiple={false}
            />
            <ImageUploader
              name="mobileImageUrl"
              initial={r?.mobileImageUrl ?? ""}
              multiple={false}
            />
            <Field
              name="buttonText"
              label="Button text"
              value={r?.buttonText ?? ""}
            />
            <Field name="href" label="Destination URL" value={r?.href ?? ""} />
            <Field
              name="position"
              label="Display order"
              type="number"
              value={r?.position ?? 0}
            />
            <Field
              name="startsAt"
              label="Starts (UTC)"
              type="datetime-local"
              value={r?.startsAt?.toISOString().slice(0, 16) ?? ""}
            />
            <Field
              name="endsAt"
              label="Ends (UTC)"
              type="datetime-local"
              value={r?.endsAt?.toISOString().slice(0, 16) ?? ""}
            />
            <Toggle name="active" label="Active" checked={r?.active} />
            <button>Save banner</button>
          </ActionForm>
          {r && (
            <ActionForm action={deleteMarketing} confirm="Delete this banner?">
              <input type="hidden" name="kind" value="banners" />
              <input type="hidden" name="id" value={r.id} />
              <button>Delete banner</button>
            </ActionForm>
          )}
        </div>
      ))}
    </div>
  );
}
export async function Settings() {
 const actor=await requireAdmin("settings");
  const r = await prisma.storeSettings.findUnique({ where: { id: "store" } });
  return (
    <>
      {actor.role==="SUPER_ADMIN"&&<RoleForm/>}<div className="admin-panel">
        <h2>Integration status</h2>
        <p>
          Razorpay:{" "}
          {process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
            ? "Configured"
            : "Not configured — set server environment variables"}
        </p>
        <p>
          Image uploads:{" "}
          {process.env.SUPABASE_SERVICE_ROLE_KEY
            ? "Configured"
            : "Requires SUPABASE_SERVICE_ROLE_KEY and a public product-images bucket"}
        </p>
        <p>
          Currency: INR. Email delivery requires an email service; notification
          preferences alone do not send messages.
        </p>
      </div>
      <ActionForm action={saveSettings}>
        <div className="admin-grid">
          <Field
            name="name"
            label="Store name"
            value={r?.name ?? "Quanta Computures"}
            required
          />
          <Field
            name="email"
            label="Store email"
            type="email"
            value={r?.email ?? ""}
            required
          />
          <Field name="phone" label="Phone" value={r?.phone ?? ""} />
          <Field
            name="address"
            label="Store address"
            value={r?.address ?? ""}
          />
          <Field
            name="businessInfo"
            label="Business information"
            value={r?.businessInfo ?? ""}
          />
          <Field name="logoUrl" label="Logo URL" value={r?.logoUrl ?? ""} />
          <Field
            name="shippingCharge"
            label="Shipping charge (INR)"
            type="number"
            value={Number(r?.shippingCharge ?? 499)}
          />
          <Field
            name="freeShippingThreshold"
            label="Free shipping threshold (INR)"
            type="number"
            value={Number(r?.freeShippingThreshold ?? 50000)}
          />
          <Field
            name="taxRate"
            label="Default tax rate (%) — added at checkout"
            type="number"
            value={Number(r?.taxRate ?? 0)}
          />
          <Field
            name="gstNumber"
            label="GST number"
            value={r?.gstNumber ?? ""}
          />
        </div>
        <Toggle
          name="codEnabled"
          label="Enable Cash on Delivery"
          checked={r?.codEnabled ?? true}
        />
        <Toggle
          name="orderNotifications"
          label="Order alerts in dashboard"
          checked={r?.orderNotifications ?? true}
        />
        <Toggle
          name="lowStockNotifications"
          label="Low-stock alerts in dashboard"
          checked={r?.lowStockNotifications ?? true}
        />
        <Toggle
          name="emailNotifications"
          label="Email notification preference (delivery service required)"
          checked={r?.emailNotifications}
        />
        <button>Save store settings</button>
      </ActionForm>
    </>
  );
}
export async function Builds() {
  const builds = await prisma.pCBuild.findMany({
    include: {
      user: { select: { name: true, email: true } },
      items: { include: { product: { select: { name: true, slug: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const categories = await prisma.category.findMany({
    where: {
      OR: [
        { componentKey: { not: null } },
        {
          name: {
            in: [
              "CPU",
              "GPU",
              "Motherboard",
              "RAM",
              "Storage",
              "PSU",
              "Case",
              "Cooler",
              "Fans",
              "OS",
            ],
          },
        },
      ],
    },
    include: { _count: { select: { products: true } } },
  });
  return (
    <>
      <section className="admin-panel">
        <h2>Component catalog</h2>
        <p>
          Edit structured specifications through the product editor. Saved
          snapshots are never overwritten by product edits.
        </p>
        <div className="admin-inline-actions">
          {categories.map((c) => (
            <Link
              key={c.id}
              className="admin-link-button"
              href={"/admin/products?category=" + c.id}
            >
              {c.name} ({c._count.products})
            </Link>
          ))}
        </div>
      </section>
      <h2>Customer configurations (latest 100)</h2>
      {builds.length ? (
        builds.map((b) => (
          <section key={b.id} className="admin-panel">
            <h2>{b.name}</h2>
            <p>
              {b.user?.name ?? b.user?.email ?? "Guest"} ·{" "}
              {b.createdAt.toLocaleString("en-IN")} ·{" "}
              {money(b.items.reduce((n, i) => n + Number(i.priceAtSave), 0))}
            </p>
            <DataTable
              headers={[
                "Component",
                "Saved product",
                "Saved price",
                "Snapshot",
              ]}
            >
              {b.items.map((i) => (
                <tr key={i.id}>
                  <td>{i.categoryKey}</td>
                  <td>
                    {i.snapshot &&
                    typeof i.snapshot === "object" &&
                    "name" in i.snapshot
                      ? String(i.snapshot.name)
                      : i.product.name}
                  </td>
                  <td>{money(Number(i.priceAtSave))}</td>
                  <td>
                    {i.snapshot ? (
                      <details>
                        <summary>Saved specifications</summary>
                        <pre>{JSON.stringify(i.snapshot, null, 2)}</pre>
                      </details>
                    ) : (
                      "Legacy build: compatibility information unavailable"
                    )}
                  </td>
                </tr>
              ))}
            </DataTable>
          </section>
        ))
      ) : (
        <Empty text="No customer configurations have been saved." />
      )}
    </>
  );
}
export async function Reports({ q }: { q: Query }) {
  const d = await dashboard(q);
  return (
    <>
      <DateRangeFilter query={q} />
      <div className="admin-grid">
        <section className="admin-panel">
          <h2>Net revenue · {money(d.revenue)}</h2>
          <AnalyticsChart points={d.revenuePoints} label="Revenue" />
        </section>
        <section className="admin-panel">
          <h2>Orders · {d.orderCount}</h2>
          <AnalyticsChart points={d.orderPoints} label="Orders" />
        </section>
      </div>
      <div className="admin-grid"><section className="admin-panel"><h2>Weekly revenue</h2><AnalyticsChart points={d.weekly} label="Weekly net revenue"/></section><section className="admin-panel"><h2>Monthly revenue</h2><AnalyticsChart points={d.monthly} label="Monthly net revenue"/></section></div><section className="admin-panel">
        <h2>Export reports</h2>
        <p>
          Exports contain real store records. Date filters apply to orders and
          payments. Maximum 10,000 records per export; narrow dates for larger
          datasets.
        </p>
        <div className="admin-inline-actions">
          {["orders", "payments", "products", "inventory", "customers"].map(
            (type) => (
              <Link
                className="admin-link-button"
                key={type}
                href={
                  "/api/admin/export?" +
                  new URLSearchParams({
                    ...Object.fromEntries(
                      Object.entries(q).filter(
                        (e): e is [string, string] => !!e[1],
                      ),
                    ),
                    type,
                  })
                }
              >
                {type} CSV ↓
              </Link>
            ),
          )}
        </div>
      </section>
      <section className="admin-panel">
        <h2>Best-selling products</h2>
        {d.sellers.map(([n, v]) => (
          <p key={n}>
            {n} · {v} units
          </p>
        ))}
        {!d.sellers.length && <Empty />}
      </section>
    </>
  );
}
