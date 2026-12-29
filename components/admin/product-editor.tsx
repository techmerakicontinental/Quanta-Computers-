import { ProductName, CatalogPicker } from "./product-fields";
import { money } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin/auth";
import { saveProduct } from "@/lib/admin/actions";
import { ActionForm, ImageUploader } from "@/components/admin/forms";
import { Field, Toggle } from "@/components/admin/ui";
import { notFound } from "next/navigation";
export async function ProductEditor({ id, view, returnTo }: {
  id: string;
  view?: boolean;
  returnTo?: string;
}) {
  await requireAdmin("products");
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
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.brand.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  if (id !== "new" && !product) notFound();
  if (view && product) return <article className="product-preview">
    <h2>{product.name}</h2>
    <p>{brands.find(b => b.id === product.brandId)?.name} · {categories.find(c => c.id === product.categoryId)?.name}</p>
    <div className="admin-image-previews">{product.images.filter(i => i.url.startsWith("https://")).map(i =>
      // eslint-disable-next-line @next/next/no-img-element
      <img key={i.url} src={i.url} width={130} height={130} alt={product.name} />
    )}</div>
    <h3>{money(Number(product.price))}</h3>
    <p>SKU {product.sku ?? product.id} · {product.inventory?.quantity ?? 0} on hand · {product.isPublished ? "Published" : "Draft"}</p>
    <strong>{product.shortDescription}</strong>
    <p style={{whiteSpace:"pre-wrap"}}>{product.description}</p>
    {product.specifications.map(spec => <p key={spec.key}><strong>{spec.key}</strong> · {spec.value}</p>)}
    {product.isPublished && <a href={"/product/"+product.slug} target="_blank" rel="noopener">Open storefront page ↗</a>}
  </article>;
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
      <ActionForm action={saveProduct} returnTo={returnTo}><input type="hidden" name="originalQuantity" value={product?.inventory?.quantity??0}/>
        <input type="hidden" name="id" value={product?.id ?? ""} />
        <div className="admin-grid">
          <ProductName initialName={product?.name} initialSlug={product?.slug} />
          <Field name="sku" label="SKU" placeholder="AMD-7800X3D" value={product?.sku ?? product?.id} required />
          <CatalogPicker label="Category" options={categories} initialId={product?.categoryId} />
          <CatalogPicker label="Brand" options={brands} initialId={product?.brandId} />
          <Field
            name="price"
            placeholder="34999"
            label="Selling price (INR)"
            type="number"
            value={product ? Number(product.price) : ""}
            required
          />
          <Field
            name="compareAt"
            placeholder="39999"
            label="Regular price (optional)"
            type="number"
            value={product?.compareAt ? Number(product.compareAt) : ""}
          />
          <Field
            name="taxRate"
            placeholder="18"
            label="Tax rate (%)"
            type="number"
            value={product ? Number(product.taxRate) : ""}
          />
          <Field
            name="quantity"
            placeholder="25"
            label="Stock on hand"
            type="number"
            value={product?.inventory?.quantity ?? ""}
          />
          <Field
            name="lowStockThreshold"
            placeholder="3"
            label="Low stock threshold"
            type="number"
            value={product?.inventory?.lowStockThreshold ?? 3}
          />
        </div>
        <label>
          Short description
          <textarea
            name="shortDescription"
            placeholder="8-core gaming processor with 3D V-Cache"
            defaultValue={product?.shortDescription ?? ""}
          />
        </label>
        <label>
          Full description
          <textarea
            name="description"
            placeholder="Describe key features, compatible hardware and what is included."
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
          (comma-separated), interface. 3D preview keys: color=white (or #hex), caseDesign=mesh, glass, solid or compact, model3d=filename.glb (deployed in public/models).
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
