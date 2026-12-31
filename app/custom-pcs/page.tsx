import { CustomerBuild } from "@/components/customer-build";

import { HeroGallery } from "@/components/hero-gallery";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import type { Metadata } from "next";
import { getProducts } from "@/lib/products";
import { ShopCatalog } from "@/components/storefront";
export const metadata: Metadata = { title: "Prebuilt PCs" };
export default async function CustomPCs({
  searchParams,
}: {
  searchParams: Promise<{ max?: string }>;
}) {
  const { max } = await searchParams;
  const cap = typeof max === "string" && /^[1-9]\d{0,8}$/.test(max) ? max : "";
  const catalog = await getProducts().catch(() => null);
  if (!catalog) return <CatalogUnavailable />;
  const products = catalog.filter((p) => p.category === "Prebuilt");
  const priority = (p: (typeof products)[number]) =>
    p.sample || p.stock <= 0 ? 2 : cap && p.price > Number(cap) ? 1 : 0;
  const featured = [...products].sort((a, b) => priority(a) - priority(b));
  return (
    <div className="qhome">
      <HeroGallery builds={[]} systems={featured} />
      <section className="shell qblock" id="studio-specs">
        <div className="qhead">
          <h2>Prebuilt PCs</h2>
        </div>
        {products.length ? (
          <ShopCatalog
            key={cap}
            prebuilt
            products={products}
            initialMax={cap}
          />
        ) : (
          <div className="empty">No custom PCs are published yet.</div>
        )}
      </section>
      <CustomerBuild />
    </div>
  );
}
