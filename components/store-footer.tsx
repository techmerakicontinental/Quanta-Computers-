"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
const groups = [
  [
    "Shop",
    ["All products", "/shop"],
    ["Brands", "/brands"],
    ["Prebuilt PCs", "/custom-pcs"],
    ["PC builder", "/pc-builder"],
    ["Recent builds", "/recent-builds"],
    ["New arrivals", "/#arrivals"],
    ["Deals", "/#deals"],
  ],
  [
    "My Quanta",
    ["My account", "/account"],
    ["Saved builds", "/account/saved-builds"],
    ["Wishlist", "/account/wishlist"],
    ["Orders", "/account/orders"],
    ["Profile & address", "/account/profile"],
    ["Shopping cart", "/cart"],
  ],
  [
    "Support",
    ["About Quanta", "/about"],
    ["Contact us", "/contact"],
    ["FAQs", "/faq"],
    ["Request a quote", "/#pc-inquiry"],
  ],
  [
    "Policies",
    ["Shipping", "/shipping-policy"],
    ["Returns & warranty", "/return-policy"],
    ["Cancellations", "/return-policy#topic-1"],
    ["Refunds", "/return-policy#topic-4"],
    ["Privacy", "/privacy-policy"],
    ["Terms of service", "/terms"],
  ],
] as const;
export function StoreFooter({
  children,
  store,
}: {
  children: ReactNode;
  store: {
    name: string;
    businessInfo: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
  };
}) {
  const path = usePathname();
  if (path.startsWith("/admin")) return children;
  return (
    <footer className="quantaEnd">
      <div className="endLead">
        <div>
          <small>Interactive PC builder</small>
          <h2>Have a parts list in mind?</h2>
        </div>
        <Link href="/pc-builder">
          Open PC builder <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="endGrid">
        <div className="endCompany">
          <Link href="/" className="endName">
            QUANTA <span>COMPUTURES</span>
          </Link>
          <p>
            {store.businessInfo ||
              "Choose individual components, compare complete PCs or plan a custom build around the games and software you use."}
          </p>
          <address id="store-contact">
            {store.phone && (
              <a href={"tel:" + store.phone.replace(/[^+0-9]/g, "")}>
                {store.phone}
              </a>
            )}
            {store.email && <a href={"mailto:" + store.email}>{store.email}</a>}
            {store.address && <span>{store.address}</span>}
          </address>
        </div>
        {groups.map(([title, ...links]) => (
          <nav key={title} aria-label={"Footer " + title}>
            <h3>{title}</h3>
            {links.map(([name, url]) => (
              <Link key={url} href={url}>
                {name}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="endParts">
        <small>Components</small>
        {[
          ["CPU", "Processors"],
          ["GPU", "Graphics cards"],
          ["Motherboard", "Motherboards"],
          ["RAM", "Memory"],
          ["Storage", "Storage"],
          ["Cooler", "CPU coolers"],
          ["Case", "Cabinets"],
          ["PSU", "Power supplies"],
        ].map(([key, label]) => (
          <Link href={"/shop?category=" + key} key={key}>
            {label}
          </Link>
        ))}
      </div>
      <div className="endParts">
        <small>Build studio</small>
        <Link href="/#plan">Plan by budget</Link>
        <Link href="/#studio-specs">Compare builds</Link>
        <Link href="/#customer-build">Afterglow film</Link>
        <Link href="/pc-builder#configure-pc">3D preview</Link>
        <Link href="/#buying-guide">Buying guide</Link>
        <Link href="/#pc-inquiry">Custom PC enquiries</Link>
      </div>
      <div className="endMark" aria-hidden="true">
        QUANTA
      </div>
      <div className="endBase">
        <strong>
          © {new Date().getFullYear()} {store.name}
        </strong>
        <span>
          Demo catalog and inventory are sample data. No orders or payments are
          processed by this preview.
        </span>
        <small>Power your next build.</small>
      </div>
    </footer>
  );
}
