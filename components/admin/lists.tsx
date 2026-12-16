import { ProductEditor } from "./product-editor";
import { ProductDialog } from "./product-dialog";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { paging, orderWhere, type Query } from "@/lib/admin/data";
import { money } from "@/lib/catalog";
import { DataTable, Empty, Pagination, StatusBadge } from "./ui";
import { ActionForm } from "./forms";
import {
  productAction,
  adjustInventory,
  setCustomerStatus,
  moderateReview,
} from "@/lib/admin/actions";
export async function Products({ q }: { q: Query }) {
  const params = new URLSearchParams();
  for (const key of ["q","category","brand","stock","sort","page"]) {
    const value = q[key];
    if (typeof value === "string") params.set(key, value);
  }
  const back = "/admin/products" + (params.size ? "?" + params : "");
  function popup(id: string, mode = "edit") {
    const query = new URLSearchParams(params);
    query.set("product", id);
    query.set("mode", mode);
    return "/admin/products?" + query;
  }
  const { page, skip, take } = paging(q);
  const where = {
    ...(q.q
      ? {
          OR: [
            { name: { contains: q.q, mode: "insensitive" as const } },
            { sku: { contains: q.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(q.category ? { categoryId: q.category } : {}),
    ...(q.brand ? { brandId: q.brand } : {}),
    ...(q.stock === "out"
      ? { inventory: { quantity: 0 } }
      : q.stock === "low"
        ? {
            inventory: {
              quantity: { lte: prisma.inventory.fields.lowStockThreshold },
            },
          }
        : {}),
  };
  const [rows, total, categories, brands] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: true,
        brand: true,
        inventory: true,
        images: { take: 1, orderBy: { position: "asc" } },
      },
      skip,
      take,
      orderBy: q.sort === "price" ? { price: "asc" } : { createdAt: "desc" },
    }),
    prisma.product.count({ where }),
    prisma.category.findMany(),
    prisma.brand.findMany(),
  ]);
  return (
    <>
      {typeof q.product === "string" && q.product && (
        <ProductDialog back={back} title={q.product === "new" ? "Add product" : q.mode === "view" ? "View product" : "Edit product"}>
          <ProductEditor key={q.product} id={q.product} view={q.mode === "view"} returnTo={back} />
        </ProductDialog>
      )}
      <div className="admin-page-heading">
        <p>{total} products in your catalog</p>
        <Link className="admin-link-button" scroll={false} href={popup("new")}>
          + Add product
        </Link>
      </div>
      <form className="admin-filters">
        <input name="q" placeholder="Search name or SKU" defaultValue={q.q} />
        <select name="category" defaultValue={q.category}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="brand" defaultValue={q.brand}>
          <option value="">All brands</option>
          {brands.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="stock" defaultValue={q.stock}>
          <option value="">All stock</option>
          <option value="out">Out of stock</option>
          <option value="low">Low stock</option>
        </select>
        <select name="sort" defaultValue={q.sort}>
          <option value="new">Newest</option>
          <option value="price">Price ascending</option>
        </select>
        <button>Filter</button>
      </form>
      {rows.length ? (
        <ActionForm
          action={productAction}
          confirm="Apply this action to all selected products?"
        >
          <DataTable
            headers={[
              "Select",
              "Product",
              "SKU / Brand",
              "Category",
              "Price",
              "Stock",
              "Status",
              "Created",
              "Actions",
            ]}
          >
            {rows.map((p) => (
              <tr key={p.id}>
                <td>
                  <input
                    aria-label={"Select " + p.name}
                    type="checkbox"
                    name="id"
                    value={p.id}
                  />
                </td>
                <td>
                  {p.images[0]?.url.startsWith("https://") && (
                    <img src={p.images[0].url} width={45} height={45} alt="" />
                  )}
                  {p.name}
                  <small>{p.isSample ? "Sample product" : ""}</small>
                </td>
                <td>
                  {p.sku ?? "—"}
                  <small>{p.brand.name}</small>
                </td>
                <td>{p.category.name}</td>
                <td>
                  {money(Number(p.price))}
                  <small>{p.compareAt ? money(Number(p.compareAt)) : ""}</small>
                </td>
                <td>
                  {(p.inventory?.quantity ?? 0) - (p.inventory?.reserved ?? 0)}
                </td>
                <td>
                  <StatusBadge value={p.isPublished ? "ACTIVE" : "DRAFT"} />
                </td>
                <td>{p.createdAt.toLocaleDateString("en-IN")}</td>
                <td>
                  <Link scroll={false} href={popup(p.id)}>Edit</Link> ·{" "}
                  <Link scroll={false} href={popup(p.id,"view")}>View</Link>
                </td>
              </tr>
            ))}
          </DataTable>
          <div className="admin-inline-actions">
            <select name="operation">
              <option value="publish">Publish selected</option>
              <option value="unpublish">Unpublish selected</option>
              <option value="delete">Delete selected</option>
            </select>
            <button>Apply bulk action</button>
          </div>
        </ActionForm>
      ) : (
        <Empty />
      )}
      <Pagination page={page} total={total} path="/admin/products" query={q} />
    </>
  );
}
export async function Orders({ q }: { q: Query }) {
  const { page, skip, take } = paging(q);
  const where = orderWhere(q);
  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        user: { select: { name: true, email: true } },
        items: { select: { quantity: true } },
      },
      skip,
      take,
      orderBy:
        q.sort === "oldest"
          ? { createdAt: "asc" }
          : q.sort === "amount"
            ? { total: "desc" }
            : { createdAt: "desc" },
    }),
    prisma.order.count({ where }),
  ]);
  return (
    <>
      <form className="admin-filters">
        <input
          name="q"
          defaultValue={q.q}
          placeholder="Order ID, name, email"
        />
        <select name="status" defaultValue={q.status}>
          <option value="">All statuses</option>
          {[
            "PENDING",
            "CONFIRMED",
            "PROCESSING",
            "SHIPPED",
            "DELIVERED",
            "CANCELLED",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select name="payment" defaultValue={q.payment}>
          <option value="">All payments</option>
          {["PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
        <select name="sort" defaultValue={q.sort}>
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="amount">Amount descending</option>
        </select>
        <select name="range" defaultValue={q.range}>
          <option value="">All dates</option>
          <option value="7">7 days</option>
          <option value="30">30 days</option>
          <option value="90">3 months</option>
          <option value="custom">Custom</option>
        </select>
        <input name="from" type="date" defaultValue={q.from} />
        <input name="until" type="date" defaultValue={q.until} />
        <button>Filter</button>
      </form>
      <Link
        className="admin-link-button"
        href={
          "/api/admin/export?type=orders&" +
          new URLSearchParams(
            Object.entries(q).filter((e): e is [string, string] => !!e[1]),
          )
        }
      >
        Export CSV
      </Link>
      {rows.length ? (
        <DataTable
          headers={[
            "Order",
            "Customer",
            "Date",
            "Items",
            "Amount",
            "Method",
            "Payment",
            "Status",
            "Actions",
          ]}
        >
          {rows.map((o) => (
            <tr key={o.id}>
              <td>{o.orderNumber}</td>
              <td>
                {o.user?.name ?? "—"}
                <small>{o.user?.email}</small>
              </td>
              <td>{o.createdAt.toLocaleDateString("en-IN")}</td>
              <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
              <td>{money(Number(o.total))}</td>
              <td>{o.paymentMethod}</td>
              <td>
                <StatusBadge value={o.paymentStatus} />
              </td>
              <td>
                <StatusBadge value={o.status} />
              </td>
              <td>
                <Link href={"/admin/orders/" + o.id}>Manage →</Link>
              </td>
            </tr>
          ))}
        </DataTable>
      ) : (
        <Empty />
      )}
      <Pagination page={page} total={total} path="/admin/orders" query={q} />
    </>
  );
}
export async function Inventory({ q }: { q: Query }) {
  const { page, skip, take } = paging(q);
  const where = {
    ...(q.q
      ? {
          product: {
            OR: [
              { name: { contains: q.q, mode: "insensitive" as const } },
              { sku: { contains: q.q, mode: "insensitive" as const } },
            ],
          },
        }
      : {}),
    ...(q.stock === "low"
      ? { quantity: { lte: prisma.inventory.fields.lowStockThreshold } }
      : q.stock === "out"
        ? { quantity: 0 }
        : {}),
  };
  const [rows, total, history] = await Promise.all([
    prisma.inventory.findMany({
      where,
      include: { product: true },
      skip,
      take,
      orderBy: { quantity: "asc" },
    }),
    prisma.inventory.count({ where }),
    prisma.inventoryMovement.findMany({
      where: q.productId ? { productId: q.productId } : {},
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);
  return (
    <>
      <form className="admin-filters">
        <input name="q" defaultValue={q.q} placeholder="Product or SKU" />
        <select name="stock" defaultValue={q.stock}>
          <option value="">All stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
        <button>Filter</button>
      </form>
      <DataTable
        headers={[
          "Product",
          "SKU",
          "On hand",
          "Reserved",
          "Available",
          "Threshold",
          "Adjustment",
        ]}
      >
        {rows.map((i) => (
          <tr key={i.id}>
            <td>
              {i.product.name}
              <small>
                <Link href={"/admin/inventory?productId=" + i.productId}>
                  History
                </Link>
              </small>
            </td>
            <td>{i.product.sku ?? "—"}</td>
            <td>{i.quantity}</td>
            <td>{i.reserved}</td>
            <td>
              <StatusBadge value={String(i.quantity - i.reserved)} />
            </td>
            <td>{i.lowStockThreshold}</td>
            <td>
              <ActionForm
                action={adjustInventory}
                confirm="Apply this stock adjustment?"
              >
                <input type="hidden" name="productId" value={i.productId} />
                <input
                  name="delta"
                  type="number"
                  step="1"
                  placeholder="+ / − quantity"
                  required
                />
                <input
                  name="reason"
                  minLength={3}
                  maxLength={500}
                  placeholder="Adjustment reason"
                  required
                />
                <button>Adjust</button>
              </ActionForm>
            </td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={page} total={total} path="/admin/inventory" query={q} />
      <h2>
        Inventory movements{" "}
        {q.productId ? "for selected product" : "(latest 50)"}
      </h2>
      <DataTable headers={["Date", "Product ID", "Change", "Reason", "Actor"]}>
        {history.map((h) => (
          <tr key={h.id}>
            <td>{h.createdAt.toLocaleString("en-IN")}</td>
            <td>{h.productId}</td>
            <td>
              {h.delta > 0 ? "+" : ""}
              {h.delta}
            </td>
            <td>{h.reason}</td>
            <td>{h.actorEmail}</td>
          </tr>
        ))}
      </DataTable>
    </>
  );
}
export async function Customers({ q }: { q: Query }) {
  const { page, skip, take } = paging(q);
  const where = {
    role: "CUSTOMER" as const,
    ...(q.q
      ? {
          OR: [
            { email: { contains: q.q, mode: "insensitive" as const } },
            { name: { contains: q.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(q.status ? { disabled: q.status === "disabled" } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        disabled: true,
        profile: { select: { phone: true } },
        orders: { select: { total: true, status: true, paymentStatus: true } },
      },
      skip,
      take,
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.count({ where }),
  ]);
  return (
    <>
      <form className="admin-filters">
        <input
          name="q"
          defaultValue={q.q}
          placeholder="Customer name or email"
        />
        <select name="status" defaultValue={q.status}>
          <option value="">All accounts</option>
          <option value="active">Active</option>
          <option value="disabled">Disabled</option>
        </select>
        <button>Search</button>
      </form>
      <DataTable
        headers={[
          "Customer",
          "Phone",
          "Joined",
          "Orders",
          "Paid spending",
          "Status",
          "Action",
        ]}
      >
        {rows.map((c) => (
          <tr key={c.id}>
            <td>
              <Link href={"/admin/customers/" + c.id}>{c.name ?? c.email}</Link>
              <small>{c.email}</small>
            </td>
            <td>{c.profile?.phone ?? "—"}</td>
            <td>{c.createdAt.toLocaleDateString("en-IN")}</td>
            <td>{c.orders.length}</td>
            <td>
              {money(
                c.orders
                  .filter(
                    (o) =>
                      o.paymentStatus === "PAID" && o.status !== "CANCELLED",
                  )
                  .reduce((n, o) => n + Number(o.total), 0),
              )}
            </td>
            <td>
              <StatusBadge value={c.disabled ? "DISABLED" : "ACTIVE"} />
            </td>
            <td>
              <ActionForm
                action={setCustomerStatus}
                confirm="Change this customer's account access?"
              >
                <input type="hidden" name="id" value={c.id} />
                <input
                  type="hidden"
                  name="disabled"
                  value={String(!c.disabled)}
                />
                <button>{c.disabled ? "Enable" : "Disable"}</button>
              </ActionForm>
            </td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={page} total={total} path="/admin/customers" query={q} />
    </>
  );
}
export async function Reviews({ q }: { q: Query }) {
  const { page, skip, take } = paging(q);
  const where = {
    ...(q.q
      ? {
          OR: [
            { body: { contains: q.q, mode: "insensitive" as const } },
            {
              product: {
                name: { contains: q.q, mode: "insensitive" as const },
              },
            },
          ],
        }
      : {}),
    ...(q.rating
      ? { rating: Math.min(5, Math.max(1, Number(q.rating) || 1)) }
      : {}),
    ...(q.status ? { approved: q.status === "approved" } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        user: { select: { email: true, name: true } },
        product: { select: { name: true } },
      },
      skip,
      take,
      orderBy: { createdAt: "desc" },
    }),
    prisma.review.count({ where }),
  ]);
  return (
    <>
      <form className="admin-filters">
        <input name="q" defaultValue={q.q} placeholder="Review or product" />
        <select name="rating" defaultValue={q.rating}>
          <option value="">All ratings</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select name="status" defaultValue={q.status}>
          <option value="">All reviews</option>
          <option value="approved">Approved</option>
          <option value="pending">Not approved</option>
        </select>
        <button>Filter</button>
      </form>
      <DataTable
        headers={[
          "Customer",
          "Product",
          "Rating",
          "Review",
          "Date",
          "Status",
          "Moderate",
        ]}
      >
        {rows.map((r) => (
          <tr key={r.id}>
            <td>{r.user.name ?? r.user.email}</td>
            <td>{r.product.name}</td>
            <td>{r.rating}/5</td>
            <td>
              {r.title}
              <small>{r.body}</small>
            </td>
            <td>{r.createdAt.toLocaleDateString("en-IN")}</td>
            <td>{r.approved ? "Approved" : "Not approved"}</td>
            <td>
              <ActionForm
                action={moderateReview}
                confirm="Apply this review moderation action?"
              >
                <input type="hidden" name="id" value={r.id} />
                <select name="operation">
                  <option value="approve">Approve</option>
                  <option value="reject">Reject</option>
                  <option value="delete">Delete</option>
                </select>
                <button>Apply</button>
              </ActionForm>
            </td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={page} total={total} path="/admin/reviews" query={q} />
    </>
  );
}
