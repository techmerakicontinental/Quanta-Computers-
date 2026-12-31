import Link from "next/link";
import { money, type Product } from "@/lib/catalog";
export function Discount({
  price,
  original,
}: {
  price: number;
  original: number;
}) {
  const percent = Math.floor(((original - price) * 100) / original);
  return percent > 0 ? <span className="saving">{percent}% off</span> : null;
}
export function Comparison({
  picks,
  remove,
}: {
  picks: Product[];
  remove: (id: string) => void;
}) {
  if (!picks.length) return null;
  return (
    <section className="comparison" aria-label="Product comparison">
      <h3>Compare hardware ({picks.length}/3)</h3>
      {picks.length === 1 && (
        <p>Select another product to compare specifications.</p>
      )}
      <div>
        {picks.map((p) => (
          <article key={p.id}>
            <Link href={"/product/" + p.slug}>{p.name}</Link>
            <strong>{money(p.price)}</strong>
            <small>
              {p.sample
                ? "Sample listing"
                : p.stock > 0
                  ? "In stock"
                  : "Unavailable"}
            </small>
            {picks.length > 1 && (
              <ul>
                {p.specs
                  .filter(
                    (s) =>
                      !/^(sample|model3d)\s*:/i.test(s) &&
                      (p.category !== "Monitor" ||
                        !/^(socket|memoryType)\s*:/i.test(s)),
                  )
                  .map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
              </ul>
            )}
            <button
              type="button"
              aria-label={"Remove " + p.name + " from comparison"}
              onClick={() => remove(p.id)}
            >
              Remove
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
