import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";
import { saveProduct } from "@/lib/admin/actions";
import { ActionForm, ImageUploader } from "@/components/admin/forms";
import { Field, Toggle } from "@/components/admin/ui";
import { notFound } from "next/navigation";
export default async function ProductEditor({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin("products");
  const { id } = await params;
  const [product, categories, brands] = await Promise.all([
    id === "new"
      ? null
      : prisma.product.findUnique({
          where: { id },
          include: {
            inventory: true,
            specifications: true,
            images: { orderBy: { position: "asc" } },
          },
        }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (id !== "new" && !product) notFound();
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <h2>{product ? "Edit product" : "New product"}</h2>
          <p>
            Changes update the live catalog. Sample products cannot be
            purchased.
          </p>
        </div>
      </div>
      <ActionForm action={saveProduct}><input type="hidden" name="originalQuantity" value={product?.inventory?.quantity??0}/>
        <input type="hidden" name="id" value={product?.id ?? ""} />
        <div className="admin-grid">
          <Field
            name="name"
            label="Product name"
            value={product?.name}
            required
          />
          <Field name="slug" value={product?.slug} required />
          <Field
            name="sku"
            label="SKU"
            value={product?.sku ?? product?.id}
            required
          />
          <label>
            Category
            <select
              name="categoryId"
              defaultValue={product?.categoryId}
              required
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Brand
            <select name="brandId" defaultValue={product?.brandId} required>
              <option value="">Select brand</option>
              {brands.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <Field
            name="price"
            label="Selling price (INR)"
            type="number"
            value={Number(product?.price ?? 0)}
            required
          />
          <Field
            name="compareAt"
            label="Regular price (optional)"
            type="number"
            value={product?.compareAt ? Number(product.compareAt) : ""}
          />
          <Field
            name="taxRate"
            label="Tax rate (%)"
            type="number"
            value={Number(product?.taxRate ?? 0)}
          />
          <Field
            name="quantity"
            label="Stock on hand"
            type="number"
            value={product?.inventory?.quantity ?? 0}
          />
          <Field
            name="lowStockThreshold"
            label="Low stock threshold"
            type="number"
            value={product?.inventory?.lowStockThreshold ?? 3}
          />
        </div>
        <label>
          Short description
          <textarea
            name="shortDescription"
            defaultValue={product?.shortDescription ?? ""}
          />
        </label>
        <label>
          Full description
          <textarea
            name="description"
            defaultValue={product?.description}
            rows={5}
            required
            minLength={5}
          />
        </label>
        <ImageUploader
          initial={product?.images
            .map((i) => i.url)
            .filter((u) => u.startsWith("https://"))
            .join("\n")}
        />
        <label>
          Specifications — one key=value per line
          <textarea
            name="specifications"
            rows={10}
            defaultValue={product?.specifications
              .map((s) => `${s.key}=${s.value}`)
              .join("\n")}
            placeholder={
              "socket=AM5\nmemoryType=DDR5\nformFactor=ATX\ntdp=120\nstorageInterfaces=M.2 NVMe,SATA"
            }
          />
        </label>
        <p>
          Compatibility keys: socket, memoryType, formFactor,
          supportedFormFactors (comma-separated), tdp, wattage, gpuLengthMm,
          maxGpuLengthMm, coolerSocket (comma-separated), storageInterfaces
          (comma-separated), interface. Missing specifications remain unknown.
        </p>
        <div className="admin-grid">
          <Toggle
            name="isPublished"
            label="Published"
            checked={product?.isPublished}
          />
          <Toggle
            name="isSample"
            label="Sample product (checkout blocked)"
            checked={product?.isSample ?? true}
          />
          <Toggle
            name="featured"
            label="Featured"
            checked={product?.featured}
          />
          <Toggle
            name="bestSeller"
            label="Best seller"
            checked={product?.bestSeller}
          />
          <Toggle
            name="newArrival"
            label="New arrival"
            checked={product?.newArrival}
          />
        </div>
        <p>Backorders are disabled to prevent overselling.</p>
        <button>Save product</button>
      </ActionForm>
    </>
  );
}
