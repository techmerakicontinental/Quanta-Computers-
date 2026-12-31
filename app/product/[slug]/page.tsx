import { Discount } from "@/components/product-comparison";
import { ListingDetails } from "@/components/listing-details";
import { ProductGallery } from "@/components/product-gallery";
import { prisma } from "@/lib/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { money } from "@/lib/catalog";
import { getProduct, getProducts } from "@/lib/products";
import { ProductCard, ProductActions } from "@/components/storefront";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  return p
    ? {
        title: p.name,
        description: p.description.split("\n\n")[0].slice(0, 160),
        openGraph: {
          title: p.name,
          description: p.description.split("\n\n")[0].slice(0, 160),
        },
      }
    : { title: "Product not found" };
}
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (
    !p &&
    slug ===
      "rk-royal-kludge-rk-75-blackberry-theme-wired-gaming-mouse-item-2449261000002022237"
  ) {
    permanentRedirect(
      "/product/royal-kludge-r75-blackberry-wired-keyboard-item-2449261000002022237",
    );
  }
  if (!p) notFound();
  const reviews = await prisma.review.findMany({
    where: { productId: p.id, approved: true },
    select: {
      id: true,
      rating: true,
      title: true,
      body: true,
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  const related = (await getProducts())
    .filter((x) => x.category === p.category && x.id !== p.id)
    .slice(0, 4);
  return (
    <div className="shell">
      <div className="shophead">
        <Link href="/shop" className="spec">
          <ArrowLeft size={13} /> Back to shop
        </Link>
        <nav className="qcTrail">
          <Link href="/">Home</Link> /{" "}
          <Link href={"/shop?category=" + encodeURIComponent(p.category)}>
            {p.category}
          </Link>{" "}
          / {p.brand}
        </nav>
      </div>
      <section className="detail">
        <div className="detailvisual" style={{ position: "relative" }}>
          <ProductGallery product={p} />
        </div>
        <div>
          <div className="brand">
            {p.brand} · {p.category}
          </div>
          <h1>{p.name}</h1>
          <div className="price" style={{ fontSize: 26 }}>
            {money(p.price)}
            {p.compareAt != null && p.compareAt > p.price && (
              <>
                <small>{money(p.compareAt)}</small>
                <Discount price={p.price} original={p.compareAt} />
              </>
            )}
          </div>
          <ListingDetails product={p} />
          {p.specs.length > 0 && (
            <div
              style={{
                margin: "22px 0",
                borderTop: "1px solid var(--line)",
                borderBottom: "1px solid var(--line)",
                padding: "14px 0",
              }}
            >
              {p.specs
                .filter((s) => !/^(sample|model3d)\s*:/i.test(s))
                .map((s) => (
                  <div className="qcSpec" key={s}>
                    {s.includes(":") ? (
                      <>
                        <strong>{s.split(":")[0]}</strong>
                        <span>{s.slice(s.indexOf(":") + 1)}</span>
                      </>
                    ) : (
                      s
                    )}
                  </div>
                ))}
            </div>
          )}
          <p className="spec availability" data-stock={p.stock > 0}>
            {p.sample ? "Sample listing. " : ""}
            {p.stock > 0
              ? `Availability: ${p.sample ? "sample stock value" : "in stock"}`
              : "Currently unavailable"}
            {!p.sample && " · Live inventory value."}
          </p>
          {p.photoNotes?.[p.image] && (
            <p className="spec">
              <strong>Representative photo.</strong> {p.photoNotes[p.image]}
            </p>
          )}
          <ProductActions product={p} />
          <nav className="qcTrail">
            <Link href="/shipping-policy">Delivery information</Link>
            <Link href="/return-policy">Returns &amp; warranty</Link>
          </nav>
        </div>
      </section>
      <section className="section">
        <h2>Customer reviews</h2>
        {reviews.length ? (
          reviews.map((r) => (
            <article
              className="card"
              style={{ padding: 20, marginBottom: 10 }}
              key={r.id}
            >
              <strong>
                {r.rating}/5 · {r.title}
              </strong>
              <p>{r.body}</p>
              <small>{r.user.name || "Customer"}</small>
            </article>
          ))
        ) : (
          <p className="spec">No approved reviews yet.</p>
        )}
      </section>
      <section className="section">
        <div className="sectionhead">
          <h2>Related hardware</h2>
        </div>
        <div className="grid">
          {related.map((x) => (
            <ProductCard key={x.id} product={x} />
          ))}
        </div>
      </section>
    </div>
  );
}
