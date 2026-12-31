"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ChevronDown, Menu, Phone, Search, X } from "lucide-react";
import { CustomerLinks } from "./customer-links";
import "./store-header.css";

const groups = {
  Shop: [
    ["All hardware", "/shop"],
    ["Processors", "/shop?category=CPU"],
    ["Graphics cards", "/shop?category=GPU"],
    ["Motherboards", "/shop?category=Motherboard"],
    ["Memory", "/shop?category=RAM"],
    ["Storage", "/shop?category=Storage"],
    ["CPU coolers", "/shop?category=Cooler"],
    ["Power supplies", "/shop?category=PSU"],
    ["Cabinets", "/shop?category=Case"],
    ["Gaming gear", "/#gear"],
    ["All brands", "/brands"],
  ],
  More: [
    ["Home", "/"],
    ["AI workstations", "/#pc-inquiry"],
    ["Saved builds", "/account/saved-builds"],
    ["About Quanta", "/about"],
    ["Contact", "/contact"],
    ["Order history", "/account/orders"],
    ["Build comparison", "/#studio-specs"],
    ["Buying guide", "/#buying-guide"],
    ["Help centre", "/faq"],
  ],
};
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
  function close() {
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
          <Link href="/#customer-build">Recent builds</Link>
          {Object.entries(groups).map(([title, links]) => (
            <div className="qh-group" key={title}>
              <button
                type="button"
                aria-expanded={open === title}
                aria-controls={"qh-" + title}
                onClick={() => setOpen(open === title ? "" : title)}
              >
                {title}
                <ChevronDown size={14} />
              </button>
              <div id={"qh-" + title} hidden={open !== title}>
                {links.map(([label, url]) => (
                  <Link key={url} href={url}>
                    {label}
                  </Link>
                ))}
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
