import { BuildPaths, PlanProvider } from "@/components/build-paths";
import { BuildCollection } from "@/components/build-collection";
import { BrandStrip } from "@/components/brand-strip";
import logos from "@/lib/brand-logos.json";
import { CustomerBuild } from "@/components/customer-build";
import { BrandDirectory } from "@/components/brand-directory";
import { brandCounts } from "@/lib/brand-counts";
import { StoreCampaign } from "@/components/store-campaign";
import "./campaign.css";
import "./homepage-detail.css";
import "./quanta-home.css";
import { starters } from "@/lib/starters";

import { StoreReviews } from "@/components/store-reviews";
import { InquiryFlow } from "@/components/inquiry-flow";
import { customer } from "@/lib/customer";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import { prisma } from "@/lib/db";
export const dynamic = "force-dynamic";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  MonitorPlay,
  Wallet,
  Cpu,
  ClipboardCheck,
} from "lucide-react";
import { ProductVisual } from "@/components/product-visual";
import { ProductCard } from "@/components/storefront";
import { getProducts } from "@/lib/products";
export default async function Home() {
  const account = await customer().catch(() => null);
  const products = await getProducts().catch(() => null);
  if (!products) return <CatalogUnavailable />;
  const live = products.filter((p) => !p.sample && p.stock > 0);
  const offers = live.filter(
    (p) => p.compareAt != null && p.compareAt > p.price,
  );
  const now = new Date();
  const banners = await prisma.banner
    .findMany({
      where: {
        active: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: { position: "asc" },
    })
    .catch(() => []);

  // Lead with one available product per category before filling spare slots.
  const picks = (categories: string[]) => {
    const pool = products
      .filter((p) => categories.includes(p.category))
      .sort(
        (a, b) =>
          Number(a.sample) - Number(b.sample) ||
          Number(b.stock > 0) - Number(a.stock > 0),
      );
    const first = categories.flatMap((category) =>
      pool.filter((p) => p.category === category).slice(0, 1),
    );
    return [...new Set([...first, ...pool])].slice(0, 4);
  };
  const gear = picks(["Mouse", "Keyboard", "Headset", "Monitor"]);
  const hardware = picks([
    "GPU",
    "CPU",
    "Motherboard",
    "Cooler",
    "RAM",
    "Storage",
    "PSU",
    "Case",
  ]);
  const featured = hardware.length ? hardware : products.slice(0, 4);
  const catalogueBrands = brandCounts(products).sort(
    (a, b) => b.count - a.count,
  );
  const brands = catalogueBrands.slice(0, 6);
  const stripBrands = [
    "AMD",
    "ASUS",
    "Corsair",
    "Intel",
    "MSI",
    "Samsung",
    "Cooler Master",
    "Gigabyte",
    "NVIDIA",
    "Logitech",
    "Kingston",
    "Thermaltake",
    "Razer",
    "Lian Li",
    "DeepCool",
    "HyperX",
    "Sapphire",
    "Zotac",
  ].flatMap((name) => {
    const brand = catalogueBrands.find((b) => b.name === name);
    const logo = logos[name as keyof typeof logos];
    return brand && logo
      ? [
          {
            name,
            file: String(logo[0]),
            dark: ["AMD", "Lian Li", "Sapphire"].includes(name),
          },
        ]
      : [];
  });
  const presets = starters(products);
  const categories = [
    ["CPU", "Processors", "ryzen-7-7800x3d"],
    ["GPU", "Graphics cards", "geforce-rtx-4070-super"],
    ["Motherboard", "Motherboards", "z790-wifi-motherboard"],
    ["Cooler", "CPU coolers", "dual-tower-air-cooler"],
    ["RAM", "Memory", "32gb-ddr5-6000"],
    ["Storage", "Storage", "1tb-nvme-ssd"],
    ["PSU", "Power supplies", "850w-gold-psu"],
    ["Case", "Cabinets", "case"],
  ];
  return (
    <PlanProvider>
      <div className="qhome" id="quanta-home">
        <StoreCampaign gear={gear.length > 0} />
        <nav className="quickShop" aria-label="Shop by interest">
          <a href="#components">Components</a>
          <a href="/pc-builder">Custom PCs</a>
          <Link href="/custom-pcs">Prebuilt PCs</Link>
          {gear.length > 0 && <a href="#gear">Gaming gear</a>}
          <a href="#customer-build">Customer build</a>
          <a href="#pc-inquiry">Request a quote</a>
        </nav>
        <BrandStrip brands={stripBrands} total={catalogueBrands.length} />
        <BuildPaths
          prices={products
            .filter(
              (p) => p.category === "Prebuilt" && p.stock > 0 && !p.sample,
            )
            .map((p) => p.price)}
        />
        <BuildCollection
          presets={presets}
          tower={products.find(
            (p) =>
              p.category === "Prebuilt" &&
              p.slug.startsWith("dell-precision-3680-tower") &&
              p.image.includes("/catalog/"),
          )}
        />
        <section className="benchStory" id="customer-build">
          <div className="benchHeading">
            <div>
              <small>Customer showcase / 01</small>
              <h2>
                Inside <span>the case.</span>
              </h2>
            </div>
            <p>
              Follow the cooling tubes from the pump to the roof of the case.
              Watch the film or browse the close-ups.{" "}
              <Link href="/recent-builds" style={{ color: "#50d8ff" }}>
                Build details ↗
              </Link>
            </p>
          </div>
          <CustomerBuild />
          <div className="benchFacts">
            {[
              [
                "06",
                "RGB fans",
                "Three below the graphics card, two at the side and one at the rear.",
              ],
              [
                "03",
                "Radiator fans",
                "A separate row of fans sits above the motherboard.",
              ],
              [
                "02",
                "Memory modules",
                "Two illuminated sticks frame the cooling tubes.",
              ],
              [
                "01",
                "Pump display",
                "The round screen shows CPU and GPU temperatures.",
              ],
            ].map(([n, label, copy]) => (
              <div key={label}>
                <small>{label}</small>
                <strong>{n}</strong>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="shell qblock" id="components">
          <div className="qhead">
            <h2>
              Shop <span>components.</span>
            </h2>
            <Link href="/shop">
              Browse all <ArrowRight size={16} />
            </Link>
          </div>
          <div className="qparts">
            {categories
              .filter(([key]) => products.some((p) => p.category === key))
              .map(([key, title], i) => {
                const candidates = products.filter(
                  (p) =>
                    p.category === key &&
                    !p.sample &&
                    /^(https:\/\/|\/catalog\/|\/cabinets\/)/.test(p.image),
                );
                const preview =
                  candidates.find((p) => p.stock > 0) ?? candidates[0];
                return (
                  <Link key={key} href={"/shop?category=" + key}>
                    <small>0{i + 1}</small>
                    {preview ? (
                      <ProductVisual product={preview} />
                    ) : (
                      <span className="qcNoPhoto">
                        Browse {title.toLowerCase()}
                      </span>
                    )}
                    <span>
                      {title}
                      <ArrowUpRight size={15} />
                    </span>
                  </Link>
                );
              })}
          </div>
        </section>

        <section className="shell qblock">
          <div className="qhead">
            <h2>
              Hardware <span>picks.</span>
            </h2>
            <Link href="/shop">
              Shop all <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          {!products.length && <p>New hardware is coming soon.</p>}
        </section>

        {brands.length > 0 && (
          <section className="shell qblock">
            <div className="qhead" style={{ flexWrap: "wrap" }}>
              <h2>
                Shop by <span>brand.</span>
              </h2>
              <Link href="/brands">
                View all brands <ArrowRight size={16} />
              </Link>
            </div>
            <BrandDirectory brands={brands} />
          </section>
        )}
        {gear.length > 0 && (
          <section className="shell qblock" id="gear">
            <div className="qhead">
              <h2>
                Gaming <span>gear.</span>
              </h2>
            </div>
            <div className="gearLinks">
              {[...new Set(gear.map((p) => p.category))].map((category) => (
                <Link href={"/shop?category=" + category} key={category}>
                  {category === "Mouse" ? "Mice" : category + "s"}{" "}
                  <ArrowRight size={15} />
                </Link>
              ))}
            </div>
            <div className="grid">
              {gear.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
        {banners.map((b) => (
          <section className="shell section" key={b.id}>
            <div className="banner">
              <div>
                <h2>{b.title}</h2>
                <p>{b.subtitle}</p>
                {b.href && (
                  <Link className="btn" href={b.href}>
                    {b.buttonText || "Explore"}
                  </Link>
                )}
              </div>
              {b.imageUrl && (
                <picture>
                  {b.mobileImageUrl && (
                    <source
                      media="(max-width:600px)"
                      srcSet={b.mobileImageUrl}
                    />
                  )}
                  <img
                    src={b.imageUrl}
                    alt={b.title}
                    style={{
                      maxWidth: "45%",
                      maxHeight: 200,
                      objectFit: "contain",
                    }}
                  />
                </picture>
              )}
            </div>
          </section>
        ))}
        {(
          [
            ["arrivals", "New arrivals", live.slice(0, 4)],
            ["deals", "Current deals", offers.slice(0, 4)],
          ] as const
        ).map(([id, title, items]) => (
          <section key={id} id={id} className="shell qblock">
            <div className="qhead">
              <h2>{title}</h2>
              <Link href="/shop">Shop all →</Link>
            </div>
            {items.length ? (
              <div className="grid">
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <p>
                {id === "deals"
                  ? "No in-stock discounts right now. Browse the catalogue for current prices."
                  : "No new in-stock listings right now."}
              </p>
            )}
          </section>
        ))}
        <section className="qcService" id="buying-guide">
          <div className="shell">
            <small>QUANTA / BUYING GUIDE</small>
            <h2>
              Check <span>before checkout.</span>
            </h2>
            <div className="qcChecks">
              {[
                [
                  "Check the exact model",
                  "Compare up to three products side by side. Look for differences in memory, connectors and cooler size.",
                  "Compare hardware",
                  "/shop",
                ],
                [
                  "Check the fit",
                  "Match the CPU socket and memory type. Check GPU length and radiator clearance against the case specifications.",
                  "Check your parts",
                  "/pc-builder",
                ],
                [
                  "Keep a parts list",
                  "Save a configuration to your account so you can revisit the exact parts when you’re ready.",
                  "Saved builds",
                  "/account/saved-builds",
                ],
                [
                  "Confirm availability",
                  "Starter totals are examples. Ask for current stock and pricing for your chosen models.",
                  "Request pricing",
                  "#pc-inquiry",
                ],
                [
                  "Plan delivery",
                  "Include your PIN code when contacting us about freight charges and delivery estimates.",
                  "Contact the store",
                  "/contact",
                ],
                [
                  "Ask about cover",
                  "Confirm the warranty period for each model and who handles a claim before placing an order.",
                  "Ask about warranty",
                  "/contact",
                ],
              ].map(([title, copy, action, url], i) => (
                <Link key={title} href={url}>
                  <small>0{i + 1}</small>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                  <strong>{action} ↗</strong>
                </Link>
              ))}
            </div>
            <table>
              <caption>Prebuilt or custom?</caption>
              <thead>
                <tr>
                  <th>Decision</th>
                  <th>Prebuilt PC</th>
                  <th>Custom PC</th>
                </tr>
              </thead>
              <tbody>
                {[
                  [
                    "Starting point",
                    "A listed system",
                    "An AMD or Intel starter, or your own list",
                  ],
                  [
                    "Graphics",
                    "Check the included GPU",
                    "Choose for your monitor or software",
                  ],
                  [
                    "Budget",
                    "Compare the listed totals",
                    "Swap parts to adjust the total",
                  ],
                  [
                    "Before buying",
                    "Confirm the exact configuration",
                    "Confirm part fit, availability and assembly",
                  ],
                ].map(([label, a, b]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>{a}</td>
                    <td>{b}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td />
                  <td>
                    <Link href="/custom-pcs">Browse PCs ↗</Link>
                  </td>
                  <td>
                    <Link href="/pc-builder">Choose parts ↗</Link>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
        <section className="shell buildStories">
          <div className="qhead">
            <h2>
              Plan your <span>upgrade.</span>
            </h2>
          </div>
          <div className="storyGrid">
            <Link href="/shop?category=GPU">
              <small>01 / GRAPHICS</small>
              <h3>What’s your target resolution?</h3>
              <p>
                Start with your monitor. For the same game and settings, 1440p
                asks your GPU to draw 78% more pixels than 1080p.
              </p>
              <span>
                Explore graphics cards <ArrowRight size={16} />
              </span>
            </Link>
            <Link href="/pc-builder">
              <small>02 / COOLING</small>
              <h3>Make room for airflow.</h3>
              <p>
                Check cooler height and graphics card length before you settle
                on a case. Rotate your build to explore the layout.
              </p>
              <span>
                Open the 3D builder <ArrowRight size={16} />
              </span>
            </Link>
          </div>
        </section>

        <div className="shell notice">
          Sample listings and 3D illustrations are for reference. Actual
          finishes may vary.
        </div>
        <div className="buildProof">
          <section className="buildSteps">
            <div className="guideTop">
              <div>
                <small>Custom PC guide</small>
                <h2>
                  Plan your <span>build.</span>
                </h2>
              </div>
              <Link href="/pc-builder">
                Open Build Lab <ArrowRight size={17} />
              </Link>
            </div>
            <ol>
              {(
                [
                  [
                    MonitorPlay,
                    "Choose your workload",
                    "List your main games or apps. For gaming, note your monitor’s resolution and refresh rate.",
                  ],
                  [
                    Wallet,
                    "Set your budget",
                    "Decide how much to spend on the tower. Allow for a display and accessories if you need them.",
                  ],
                  [
                    Cpu,
                    "Reuse your parts",
                    "Share the model numbers of parts you own so we can check fit, connections and power needs.",
                  ],
                  [
                    ClipboardCheck,
                    "Check the build",
                    "Review the CPU and graphics card models, storage capacity and final price before you decide.",
                  ],
                ] as const
              ).map(([Icon, title, body], i) => (
                <li key={title}>
                  <div className="guideLine">
                    <Icon size={23} aria-hidden="true" />
                    <span>0{i + 1}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </li>
              ))}
            </ol>
          </section>
          <StoreReviews
            signedIn={!!account}
            products={
              account ? products.map(({ id, name }) => ({ id, name })) : []
            }
          />
        </div>
        <section className="shell buildGuide">
          <div>
            <small>BUILD GUIDE</small>
            <h2>
              Build <span>FAQs.</span>
            </h2>
          </div>
          <div>
            {[
              [
                "Should I start with AMD or Intel?",
                "Choose a processor based on the games or apps you use most. Compare the combined cost of the CPU, a motherboard with the right socket and compatible memory.",
              ],
              [
                "Can I change a starter build?",
                "Yes. Open either starter configuration and choose a replacement in any category. Your total updates with each selection.",
              ],
              [
                "Will my parts fit?",
                "The builder checks compatibility where specifications are available. The 3D view is illustrative. Confirm dimensions, power connectors and clearance in the manufacturer specifications before ordering.",
              ],
              [
                "What does sample mean?",
                "Sample prices and stock are for exploring configurations. Confirm the exact parts and availability with the store before buying.",
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="qcFind">
          <div className="shell">
            <div>
              <small>QUANTA / PART FINDER</small>
              <h2>
                Find a <span>part.</span>
              </h2>
              <p>Search the catalogue by part name or model number.</p>
            </div>
            <form action="/shop">
              <div>
                <input
                  name="q"
                  required
                  aria-label="Find a part"
                  placeholder="Try Ryzen 7 7800X3D"
                />
                <button aria-label="Search catalogue">
                  <ArrowRight />
                </button>
              </div>
              {["Ryzen", "GeForce", "DDR5", "NVMe"].map((q) => (
                <Link href={"/shop?q=" + q} key={q}>
                  {q} ↗
                </Link>
              ))}
            </form>
          </div>
        </section>
        <InquiryFlow
          email={account?.email ?? ""}
          name={account?.name ?? ""}
          phone={account?.profile?.phone ?? ""}
        />
      </div>
    </PlanProvider>
  );
}
