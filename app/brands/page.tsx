import { BrandDirectory } from "@/components/brand-directory";
import { brandCounts } from "@/lib/brand-counts";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import { getProducts } from "@/lib/products";
export const dynamic = "force-dynamic";
export const metadata = { title: "All brands" };
export default async function Brands() {
  const products = await getProducts().catch(() => null);
  if (!products) return <CatalogUnavailable />;
  return (
    <div
      className="qhome"
      style={{ background: "#080B12", color: "white", paddingBlock: 48 }}
    >
      <div className="shell">
        <h1 style={{ fontSize: "clamp(32px,4vw,56px)", color: "white" }}>
          Shop by brand
        </h1>
        <p style={{color:"#b6cae4",marginBottom:24}}>Find a manufacturer and explore its products in the catalogue.</p><BrandDirectory brands={brandCounts(products)} searchable />
      </div>
    </div>
  );
}
