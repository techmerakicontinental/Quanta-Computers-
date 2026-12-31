"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Menu,
  Truck,
  Camera,
  CircleHelp,
  Headphones,
  Fan,
  Layers,
  Phone,
  Search,
  X,
} from "lucide-react";
import { CustomerLinks } from "./customer-links";
import "./store-header.css";

const shopSections = [
  [
    "Graphics cards",
    [
      ["All graphics cards", "GPU"],
      ["GeForce RTX", "GPU&q=RTX"],
      ["AMD Radeon", "GPU&q=Radeon"],
    ],
  ],
  [
    "Processors",
    [
      ["All processors", "CPU"],
      ["AMD Ryzen", "CPU&q=Ryzen"],
      ["Intel Core", "CPU&q=Core"],
    ],
  ],
  [
    "Boards & memory",
    [
      ["Motherboards", "Motherboard"],
      ["Memory", "RAM"],
      ["Storage", "Storage"],
    ],
  ],
  [
    "Cooling & power",
    [
      ["CPU coolers", "Cooler"],
      ["Case fans", "Fans"],
      ["Power supplies", "PSU"],
      ["Cabinets", "Case"],
    ],
  ],
  [
    "Gaming gear",
    [
      ["Monitors", "Monitor"],
      ["Keyboards", "Keyboard"],
      ["Mice", "Mouse"],
      ["Headsets", "Headset"],
    ],
  ],
] as const;
function ShopMenu() {
  return (
    <>
      <div className="qh-categories">
        {shopSections.map(([name, items]) => (
          <div key={name}>
            <strong>{name}</strong>
            {items.map(([label, filter]) => (
              <Link
                prefetch={false}
                key={filter}
                href={"/shop?category=" + filter}
              >
                {label}
              </Link>
            ))}
          </div>
        ))}
        <div>
          <strong>Brands</strong>
          {["ASUS", "MSI", "Corsair", "AMD"].map((name) => (
            <Link key={name} prefetch={false} href={"/shop?brand=" + name}>
              {name}
            </Link>
          ))}
          <Link href="/brands">All brands ↗</Link>
        </div>
      </div>
      <div className="qh-tiles">
        {[
          ["Graphics cards", "Explore GPUs", "2527", "/shop?category=GPU"],
          ["Custom PCs", "Open Build Lab", "2541", "/pc-builder"],
          ["Cooling", "Shop CPU coolers", "2530", "/shop?category=Cooler"],
          ["Recent builds", "See Afterglow", "view-2544", "/recent-builds"],
        ].map(([title, desc, id, url]) => (
          <Link key={title} prefetch={false} href={url}>
            <span
              style={{ backgroundImage: "url(/afterglow/" + id + ".webp)" }}
            />
            <b>{title}</b>
            <small>{desc} ↗</small>
          </Link>
        ))}
      </div>
      <div className="qh-all">
        <Link href="/#gear">Gaming gear</Link>
        <Link href="/shop">
          All hardware <ArrowRight size={16} />
        </Link>
      </div>
    </>
  );
}

const more = [
  [
    "Discover",
    [
      ["Home", "/"],
      ["Latest arrivals", "/#arrivals"],
      ["Deals", "/#deals"],
      ["About Quanta", "/about"],
    ],
  ],
  [
    "Plan a build",
    [
      ["Plan by budget", "/#plan"],
      ["Build comparison", "/#studio-specs"],
      ["Buying guide", "/#buying-guide"],
      ["Saved builds", "/account/saved-builds"],
    ],
  ],
  [
    "Customer care",
    [
      ["Contact", "/contact"],
      ["Help centre", "/faq"],
      ["Order history", "/account/orders"],
      ["Profile & address", "/account/profile"],
    ],
  ],
  [
    "Policies",
    [
      ["Shipping", "/shipping-policy"],
      ["Returns & warranty", "/return-policy"],
      ["Privacy", "/privacy-policy"],
      ["Terms of service", "/terms"],
    ],
  ],
] as const;
export function StoreHeader({
  children,
  phone,
}: {
  children: ReactNode;
  phone: string;
}) {
  const path = usePathname(),
    admin = path.startsWith("/admin");
  const [open, setOpen] = useState(""),
    [mobile, setMobile] = useState(false);
  const root = useRef<HTMLElement>(null),
    search = useRef<HTMLInputElement>(null),
    toggle = useRef<HTMLButtonElement>(null);
  const hovered = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function close() {
    clearTimeout(timer.current);
    setOpen("");
    setMobile(false);
  }
  useEffect(() => {
    close();
    if (admin) return;
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) close();
    }
    function key(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (
        e.key === "/" &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !(e.target as Element)?.closest(
          "input,select,textarea,[contenteditable]",
        )
      ) {
        e.preventDefault();
        close();
        search.current?.focus();
      }
      if (e.key === "Escape") {
        clearTimeout(timer.current);
        hovered.current = "";
        const active = root.current?.querySelector<HTMLButtonElement>(
          ".qh-group button[aria-expanded=true]",
        );
        if (active) {
          setOpen("");
          active.focus();
        } else if (toggle.current?.getAttribute("aria-expanded") === "true") {
          close();
          toggle.current.focus();
        } else search.current?.blur();
      }
    }
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [path, admin]);
  if (admin) return children;
  return (
    <header
      className="qh"
      ref={root}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) close();
      }}
    >
      <div className="qh-info" role="navigation" aria-label="Quick links">
        <div>
          <Link href="/pc-builder#configure-pc">
            <Fan size={14} />
            <strong>Build Lab</strong>
            <span>·</span>
            <span>Configure in 3D</span>
          </Link>
          <Link href="/recent-builds">
            <Camera size={14} />
            Recent builds
          </Link>
          <Link href="/brands">
            <Layers size={14} />
            Browse brands
          </Link>
        </div>
        <div>
          {phone ? (
            <a href={"tel:" + phone}>
              <Phone size={13} />
              {phone}
            </a>
          ) : (
            <Link href="/faq">
              <CircleHelp size={14} />
              Help centre
            </Link>
          )}
          <Link href="/contact">
            <Headphones size={14} />
            Support
          </Link>
          <Link href="/account/orders">
            <Truck size={15} />
            Track order
          </Link>
        </div>
      </div>
      <div className="qh-inner">
        <button
          type="button"
          ref={toggle}
          className="qh-toggle"
          aria-expanded={mobile}
          aria-controls="qh-nav"
          aria-label={mobile ? "Close navigation" : "Open navigation"}
          onClick={() => {
            setMobile(!mobile);
            setOpen("");
          }}
        >
          {mobile ? <X /> : <Menu />}
        </button>
        <Link href="/" className="qh-brand" aria-label="Quanta Computures home">
          QUANTA<span>COMPUTURES</span>
        </Link>
        <nav id="qh-nav" aria-label="Main" data-expanded={mobile}>
          <Link href="/pc-builder">Custom PCs</Link>
          <Link href="/custom-pcs">Prebuilt PCs</Link>
          <Link href="/recent-builds">Recent builds</Link>
          {["Shop", "More"].map((title) => (
            <div
              className="qh-group"
              key={title}
              onFocus={() => clearTimeout(timer.current)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse" && window.innerWidth >= 1191) {
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => {
                    if (open !== title) hovered.current = title;
                    setOpen(title);
                  }, 170);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse" && window.innerWidth >= 1191) {
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => setOpen(""), 240);
                }
              }}
            >
              <button
                type="button"
                aria-expanded={open === title}
                aria-controls={"qh-" + title}
                onClick={(event) => {
                  clearTimeout(timer.current);
                  setOpen(
                    open === title &&
                      (event.detail === 0 || hovered.current !== title)
                      ? ""
                      : title,
                  );
                  hovered.current = "";
                }}
              >
                {title}
                <ChevronDown size={14} />
              </button>
              <div id={"qh-" + title} hidden={open !== title}>
                {title === "Shop" ? (
                  <ShopMenu />
                ) : (
                  more.map(([heading, items]) => (
                    <div key={heading}>
                      <strong>{heading}</strong>
                      {items.map(([label, url]) => (
                        <Link key={url} href={url}>
                          {label}
                        </Link>
                      ))}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </nav>
        <form action="/shop" role="search" onFocus={close}>
          <button aria-label="Search">
            <Search size={17} />
          </button>
          <input
            name="q"
            ref={search}
            placeholder="Search hardware"
            aria-label="Search hardware"
            aria-keyshortcuts="/"
          />
          <kbd>/</kbd>
        </form>
        <div className="qh-tools" onFocus={close}>
          <a
            className="qh-contact"
            aria-label={phone ? "Call Quanta" : "Contact Quanta"}
            href={phone ? "tel:" + phone : "/contact"}
          >
            <Phone size={18} />
          </a>
          <CustomerLinks />
        </div>
        <Link className="qh-quote" href="/#pc-inquiry">
          Get a quote <ArrowRight size={16} />
        </Link>
      </div>
    </header>
  );
}
