import Link from "next/link";

export function CatalogUnavailable() {
  return <section className="shell section">
    <div className="banner" role="status">
      <div>
        <h1>Catalog temporarily unavailable</h1>
        <p>We can’t load products right now. Please try again later.</p>
      </div>
      <Link href="/cart" className="btn secondary">View cart</Link>
    </div>
  </section>;
}
