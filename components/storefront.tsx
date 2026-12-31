"use client";
import { CategoryGuide } from "./category-guide";
import { Discount, Comparison } from "./product-comparison";
import { ProductVisual } from "./product-visual";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FavoriteButton } from "./customer-links";
import {
  Search,
  ShoppingBag,
  Check,
  AlertTriangle,
  HelpCircle,
  SlidersHorizontal,
} from "lucide-react";
import { categories, compatibility, money, products } from "@/lib/catalog";
import type { Product } from "@/lib/catalog";
import { useCart } from "@/store/cart";
export function ProductCard({
  product,
  compare,
}: {
  product: Product;
  compare?: { checked: boolean; disabled: boolean; toggle: () => void };
}) {
  const [added, setAdded] = useState(false);
  const add = useCart((s) => s.add);
  return (
    <article className="card shop-product">
      <Link href={`/product/${product.slug}`}>
        <ProductVisual product={product} />
        <div className="productbody">
          <div className="item-meta">
            <div className="brand">{product.brand}</div>
            <span data-stock={product.stock > 0}>
              {product.stock < 1
                ? "Unavailable"
                : product.sample
                  ? "Sample"
                  : "In stock"}
            </span>
          </div>
          <h3>{product.name}</h3>
          <div className="spec">
            {product.specs
              .filter(
                (s) =>
                  !/^(sample|model3d)\s*:/i.test(s) &&
                  (product.category !== "Monitor" ||
                    !/^(socket|memoryType)\s*:/i.test(s)),
              )
              .map((s) => s.replace(/([a-z])([A-Z])/g, "$1 $2"))
              .slice(0, 2)
              .join(" · ")}
          </div>
          <div className="price">
            {money(product.price)}
            {product.compareAt != null && product.compareAt > product.price && (
              <>
                <small>{money(product.compareAt)}</small>
                <Discount price={product.price} original={product.compareAt} />
              </>
            )}
          </div>
        </div>
      </Link>
      <div className="productbody" style={{ paddingTop: 0 }}>
        <div className="addrow">
          <button
            className="btn"
            disabled={product.stock < 1}
            onClick={() => {
              add(product);
              setAdded(true);
              setTimeout(() => setAdded(false), 1500);
            }}
          >
            <ShoppingBag size={14} />
            {product.stock < 1
              ? "Unavailable"
              : added
                ? "Added to cart"
                : "Add to cart"}
          </button>
          <FavoriteButton id={product.id} />
        </div>
        {compare && (
          <label className="compare-choice">
            <input
              type="checkbox"
              checked={compare.checked}
              disabled={compare.disabled}
              onChange={compare.toggle}
            />
            Compare
          </label>
        )}
      </div>
    </article>
  );
}
export function ProductActions({ product }: { product: Product }) {
  const [qty, setQty] = useState(1);
  const inCart = useCart(
    (s) => s.items.find((i) => i.product.id === product.id)?.quantity ?? 0,
  );
  const remaining = Math.max(0, product.stock - inCart);
  const add = useCart((s) => s.add),
    [added, setAdded] = useState(false);
  return (
    <div className="actions">
      {remaining > 0 && (
        <div className="qcQty">
          <button
            aria-label="Decrease quantity"
            disabled={qty <= 1}
            onClick={() => setQty(qty - 1)}
          >
            −
          </button>
          <output aria-label="Quantity">{qty}</output>
          <button
            aria-label="Increase quantity"
            disabled={qty >= remaining}
            onClick={() => setQty(qty + 1)}
          >
            +
          </button>
        </div>
      )}
      <button
        className="btn"
        disabled={remaining < 1}
        onClick={() => {
          const cart = useCart.getState();
          const prior =
            cart.items.find((i) => i.product.id === product.id)?.quantity ?? 0;
          if (prior >= product.stock) return;
          if (!prior) add(product);
          if (prior || qty > 1)
            cart.setQuantity(product.id, Math.min(product.stock, prior + qty));
          setAdded(true);
          setQty(1);
        }}
      >
        <ShoppingBag size={15} />
        {product.stock < 1
          ? "Unavailable"
          : !remaining
            ? "All available units in cart"
            : added
              ? "Added to cart"
              : "Add to cart"}
      </button>
      <FavoriteButton id={product.id} label />
      {(added || inCart > 0) && (
        <Link className="btn secondary" href="/cart">
          View cart →
        </Link>
      )}
    </div>
  );
}
export function ShopCatalog({
  products: items = products,
  prebuilt = false,
  initialMax = "",
  initialCategory = "All",
  initialBrand = "",
  initialSearch = "",
}: {
  products?: Product[];
  prebuilt?: boolean;
  initialMax?: string;
  initialCategory?: string;
  initialBrand?: string;
  initialSearch?: string;
}) {
  const [filtersOpen, toggleFilters] = useState(false);
  const [picks, setPicks] = useState<Product[]>([]);
  const options = Array.from(
      new Set([...categories, ...items.map((p) => p.category)]),
    ),
    [limit, setLimit] = useState(36);
  const [q, setQ] = useState(initialSearch),
    [category, setCategory] = useState(
      options.some((c) => c === initialCategory) ? initialCategory : "All",
    ),
    [sort, setSort] = useState("featured"),
    [brand, setBrand] = useState(
      items.some((p) => p.brand === initialBrand) ? initialBrand : "All brands",
    );
  const [max, changeMax] = useState(initialMax),
    [available, setAvailable] = useState(!!initialMax);
  const restricted =
    available || !!max || category !== "All" || brand !== "All brands" || !!q;
  function clearFilters() {
    changeMax("");
    setAvailable(false);
    setCategory("All");
    setBrand("All brands");
    setQ("");
    setLimit(36);
  }
  const list = useMemo(() => {
    const a = items.filter(
      (p) =>
        (!available || (p.stock > 0 && !p.sample)) &&
        (!max || p.price <= Number(max)) &&
        (category === "All" || p.category === category) &&
        (brand === "All brands" || p.brand === brand) &&
        `${p.name} ${p.brand} ${p.category}`
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    );
    if (sort === "featured")
      a.sort(
        (x, y) =>
          Number(y.stock > 0) - Number(x.stock > 0) ||
          Number(y.image.startsWith("https")) -
            Number(x.image.startsWith("https")),
      );
    if (sort === "price-low") a.sort((x, y) => x.price - y.price);
    if (sort === "price-high") a.sort((x, y) => y.price - x.price);
    if (sort === "name") a.sort((x, y) => x.name.localeCompare(y.name));
    return a;
  }, [q, category, sort, brand, items, max, available]);
  return (
    <>
      <CategoryGuide category={category} brand={brand} />
      <div className="shoplayout">
        <button
          className="filter-trigger"
          aria-expanded={filtersOpen}
          aria-controls="catalog-filters"
          onClick={() => toggleFilters(!filtersOpen)}
        >
          <SlidersHorizontal size={16} />
          {filtersOpen ? "Hide filters" : "Filters"}
          {category !== "All" ? " · " + category : ""}
          {brand !== "All brands" ? " · " + brand : ""}
        </button>
        <aside className="filters" id="catalog-filters">
          <div className="stockBudget">
            <h3>Price & stock</h3>
            <label>
              Up to ₹
              <input
                aria-label="Maximum price"
                inputMode="numeric"
                maxLength={9}
                placeholder="Any price"
                value={max}
                onChange={(e) => changeMax(e.target.value.replace(/\D/g, ""))}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
              />{" "}
              In stock · exclude samples
            </label>
          </div>
          {!prebuilt && (
            <>
              <h3>Category</h3>
              <label>
                <input
                  type="radio"
                  name="catalog-category"
                  checked={category === "All"}
                  onChange={() => setCategory("All")}
                />{" "}
                All products
              </label>
              {options.map((c) => (
                <label key={c}>
                  <input
                    type="radio"
                    name="catalog-category"
                    checked={category === c}
                    onChange={() => setCategory(c)}
                  />{" "}
                  {c}
                </label>
              ))}
            </>
          )}
          <h3 style={{ marginTop: 22 }}>Brand</h3>
          <select
            aria-label="Filter by brand"
            className="select"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          >
            <option>All brands</option>
            {Array.from(new Set(items.map((p) => p.brand))).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <p className="spec" style={{ marginTop: 20 }}>
            Sample catalog data is explicitly labeled.
          </p>
          <button
            className="filter-trigger"
            onClick={() => toggleFilters(false)}
          >
            Show {list.length} {list.length === 1 ? "product" : "products"}
          </button>
        </aside>
        <div>
          <div className="toolbar">
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Search size={15} />
              <input
                className="search"
                aria-label="Search products"
                placeholder="Search products..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <span>
              {list.length} {list.length === 1 ? "product" : "products"}{" "}
              <select
                aria-label="Sort products"
                className="select"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="name">Name</option>
              </select>
            </span>
          </div>
          {restricted && (
            <div className="activeChoices">
              {max && (
                <button onClick={() => changeMax("")}>
                  Up to {money(Number(max))} ×
                </button>
              )}
              {available && (
                <button onClick={() => setAvailable(false)}>In stock ×</button>
              )}
              {category !== "All" && (
                <button onClick={() => setCategory("All")}>{category} ×</button>
              )}
              {brand !== "All brands" && (
                <button onClick={() => setBrand("All brands")}>
                  {brand} ×
                </button>
              )}
              <button onClick={clearFilters}>Clear filters</button>
            </div>
          )}
          <Comparison
            picks={picks}
            remove={(id) => setPicks((prev) => prev.filter((p) => p.id !== id))}
          />
          {list.length ? (
            <>
              <div className="grid">
                {list.slice(0, limit).map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    compare={{
                      checked: picks.includes(p),
                      disabled: picks.length >= 3 && !picks.includes(p),
                      toggle: () =>
                        setPicks((prev) =>
                          prev.includes(p)
                            ? prev.filter((x) => x !== p)
                            : [...prev, p],
                        ),
                    }}
                  />
                ))}
              </div>
              {list.length > limit && (
                <button
                  className="btn"
                  style={{ marginTop: 20 }}
                  onClick={() => setLimit((v) => v + 36)}
                >
                  Show more products
                </button>
              )}
            </>
          ) : (
            <div className="empty">No products match those filters.</div>
          )}
        </div>
      </div>
    </>
  );
}
export function Builder({
  products: items = products,
}: {
  products?: Product[];
}) {
  const [chosen, setChosen] = useState<Record<string, Product>>({});
  const add = useCart((s) => s.add);
  const slots = [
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
  ] as const;
  const selected = Object.values(chosen);
  const checks = compatibility(selected);
  const total = selected.reduce((n, p) => n + p.price, 0);
  const options = (slot: string) => items.filter((p) => p.category === slot);
  return (
    <div className="builder">
      <div className="partlist">
        {slots.map((slot) => (
          <section key={slot} className="card" style={{ padding: 15 }}>
            <div className="sectionhead" style={{ marginBottom: 10 }}>
              <div>
                <span className="eyebrow">
                  {chosen[slot] ? "Selected component" : "Choose a component"}
                </span>
                <h3 style={{ margin: "6px 0" }}>{slot}</h3>
              </div>
              <strong style={{ fontSize: 13 }}>
                {chosen[slot] ? money(chosen[slot].price) : "—"}
              </strong>
            </div>
            <select
              aria-label={`Select ${slot}`}
              className="select"
              style={{ width: "100%" }}
              value={chosen[slot]?.id ?? ""}
              onChange={(e) => {
                const p = options(slot).find((x) => x.id === e.target.value);
                setChosen((v) => ({ ...v, [slot]: p! }));
              }}
            >
              <option value="">Select {slot.toLowerCase()}…</option>
              {options(slot).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {money(p.price)}
                </option>
              ))}
            </select>
            {chosen[slot] && (
              <p className="spec">
                {chosen[slot].specs.join(" · ")}
                {chosen[slot].sample ? " · Sample data" : ""}
              </p>
            )}
          </section>
        ))}
      </div>
      <aside className="summary">
        <span className="eyebrow">Your configuration</span>
        <h3>Build summary</h3>
        {slots
          .filter((s) => chosen[s])
          .map((s) => (
            <div className="sumrow" key={s}>
              <span>{s}</span>
              <strong>{money(chosen[s]!.price)}</strong>
            </div>
          ))}
        <div className="sumrow">
          <strong>Estimated total</strong>
          <strong>{money(total)}</strong>
        </div>
        <p className="spec">
          Power estimate:{" "}
          {checks.watts
            ? `~${checks.watts}W · recommend ${checks.recommended}W PSU+`
            : "Compatibility information unavailable"}
        </p>
        <div style={{ marginTop: 15 }}>
          {checks.checks.map((c, i) => (
            <div
              key={i}
              className="spec"
              style={{
                display: "flex",
                gap: 7,
                padding: "6px 0",
                color:
                  c.state === "ok"
                    ? "#88dca5"
                    : c.state === "warn"
                      ? "#ffbe75"
                      : "#a6afbd",
              }}
            >
              {c.state === "ok" ? (
                <Check size={14} />
              ) : c.state === "warn" ? (
                <AlertTriangle size={14} />
              ) : (
                <HelpCircle size={14} />
              )}
              <span>
                <b>{c.name}:</b> {c.detail}
              </span>
            </div>
          ))}
        </div>
        <button
          className="btn"
          style={{ width: "100%", justifyContent: "center", marginTop: 18 }}
          onClick={() => {
            selected.forEach(add);
          }}
        >
          Add build to cart · {money(total)}
        </button>
        <p className="spec">
          Compatibility uses structured specifications when present. Missing
          data is shown as unavailable; review the final component list before
          purchase.
        </p>
      </aside>
    </div>
  );
}
