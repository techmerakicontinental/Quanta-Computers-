import { listingDetails } from "@/lib/listing-details";
import type { Product } from "@/lib/catalog";

export function ListingDetails({ product: p }: { product: Product }) {
  const [overview, guide] = p.description.split("\n\nBefore you buy\n");
  if (!guide)
    return (
      <div className="spec" style={{ fontSize: 13 }}>
        {p.description}
      </div>
    );
  const rows: Record<string, string> = {
    Brand: p.brand,
    Category: p.category,
    ...listingDetails(p.name, p.category),
  };
  return (
    <section style={{ marginBlock: 20, overflowWrap: "anywhere" }}>
      <h2 style={{ fontSize: 18 }}>About this item</h2>
      {overview !== p.name + "." && (
        <p className="spec" style={{ fontSize: 14, lineHeight: 1.65 }}>
          {overview}
        </p>
      )}
      <dl style={{ marginBlock: 14, fontSize: 14 }}>
        {Object.entries(rows).map(([key, value]) => (
          <div
            key={key}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)",
              gap: 16,
              padding: "10px 12px",
              borderBottom: "1px solid var(--line)",
            }}
          >
            <dt className="spec">{key}</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>{value}</dd>
          </div>
        ))}
      </dl>
      <h3 style={{ fontSize: 16 }}>Before you buy</h3>
      <p className="spec" style={{ fontSize: 14, lineHeight: 1.65 }}>
        {guide}
      </p>
    </section>
  );
}
