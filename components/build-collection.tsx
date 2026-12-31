"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef } from "react";
import type { starters } from "@/lib/starters";
import type { Product } from "@/lib/catalog";
import s from "./build-collection.module.css";

type Card = {
  name: string;
  headline: string;
  sub: string;
  view?: number;
  image?: string;
  tags: string[];
  meta: string;
  price: string;
  href: string;
  action: string;
  parts?: string[];
};
const money = (v: number) => "₹" + v.toLocaleString("en-IN");
export function BuildCollection({
  presets,
  tower,
}: {
  presets: ReturnType<typeof starters>;
  tower?: Product;
}) {
  const rail = useRef<HTMLDivElement>(null);
  function slide(direction: number) {
    const el = rail.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const stride =
      el.children[1].getBoundingClientRect().left -
      el.children[0].getBoundingClientRect().left;
    el.scrollTo({
      left:
        direction > 0 && el.scrollLeft >= max - 2
          ? 0
          : direction < 0 && el.scrollLeft <= 2
            ? max
            : el.scrollLeft + stride * direction,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  const cards: Card[] = [
    {
      name: "Afterglow",
      headline: "Radeon in glass",
      sub: "Liquid cooling · panoramic case",
      view: 2549,
      tags: ["Sapphire Pulse", "Thermaltake", "6 RGB fans"],
      meta: "Customer PC · 27s film",
      price: "Sold",
      href: "#customer-build",
      action: "Watch",
    },
    ...presets.map((p) => {
      const amd = p.key === "amd";
      return {
        name: amd ? "AMD starter" : "Intel starter",
        headline: p.parts[2].name.replace(
          /^(AMD |NVIDIA |GeForce |Radeon )+| \d+GB.*$/gi,
          "",
        ),
        sub: p.parts[0].name.replace(" Processor", ""),
        view: amd ? 2544 : 2519,
        tags: [
          p.parts[0].name.replace(" Processor", ""),
          p.parts[2].name.replace(/^(GeForce |Radeon )/, ""),
          p.parts[3].name.replace(" Memory Kit", ""),
        ],
        meta: p.parts.some((x) => x.sample) ? "Sample build" : "Customisable",
        price: money(p.total),
        href: "/pc-builder?starter=" + p.key,
        action: "Edit",
        parts: p.parts.map((x) => x.name),
      };
    }),
    ...(tower
      ? [
          {
            name: "Precision",
            headline: tower.name.replace(" Tower", ""),
            sub: "Tower workstation",
            image: tower.image.replace(
              /^https:\/\/quanta-computures\.vercel\.app\/catalog\//,
              "/catalog/",
            ),
            tags: [tower.brand, "3680 Tower", "Workstation"],
            meta: tower.stock ? "In stock" : "Out of stock",
            price: money(tower.price),
            href: "/product/" + tower.slug,
            action: "View",
          },
        ]
      : []),
    {
      name: "Custom PC",
      headline: "Your parts list",
      sub: "Gaming · creation · AI",
      image: "/afterglow/2527.webp",
      tags: ["Use case", "Budget", "Timeline"],
      meta: "Custom enquiry",
      price: "By quote",
      href: "#pc-inquiry",
      action: "Quote",
    },
  ];
  return (
    <section
      className={s.collection}
      id="studio-specs"
      aria-labelledby="build-collection-title"
    >
      <div className={s.intro}>
        <div>
          <h2 id="build-collection-title">
            Quanta <span>builds.</span>
          </h2>
          <p>
            Watch Afterglow in action, compare configurations or plan your own
            PC. Starter photos show Afterglow for reference. Parts and finishes
            vary.
          </p>
        </div>
        <div className={s.controls}>
          <Link href="/custom-pcs">
            All builds <ArrowRight size={16} />
          </Link>

          <button aria-label="Previous build" onClick={() => slide(-1)}>
            <ArrowLeft size={22} />
          </button>
          <button aria-label="Next build" onClick={() => slide(1)}>
            <ArrowRight size={22} />
          </button>
        </div>
      </div>
      <div
        className={s.cards}
        ref={rail}
        role="region"
        aria-label="PC builds"
        tabIndex={0}
      >
        {cards.map((c) => (
          <article key={c.href}>
            <Link
              className={s.poster}
              href={c.href}
              aria-label={c.action + " " + c.name}
            >
              <header>
                <b>Quanta</b>
                <h3>{c.headline}</h3>
                <small>{c.sub}</small>
              </header>
              <div className={s.photo} data-view={c.view}>
                <img
                  src={c.image || "/afterglow/view-" + c.view + ".webp"}
                  alt=""
                  loading="lazy"
                />
              </div>
              <div className={s.strip}>
                {c.parts ? (
                  [
                    c.parts[4].split(" ")[0] + " SSD",
                    c.parts[5].split(" ")[0],
                    c.parts[7].split(" ")[0],
                  ].map((t) => <span key={t}>{t}</span>)
                ) : (
                  <span>
                    {c.view
                      ? "CPU + GPU temperature display"
                      : c.href.startsWith("/product/")
                        ? "Dell · Precision series"
                        : "Start with your budget"}
                  </span>
                )}
              </div>
            </Link>
            <div className={s.body}>
              <div className={s.total}>
                <strong>{c.name}</strong>
                <b>{c.price}</b>
              </div>
              <div className={s.tags}>
                {c.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              {c.parts && (
                <details>
                  <summary>All {c.parts.length} parts</summary>
                  {c.parts.map((t) => (
                    <p key={t}>{t}</p>
                  ))}
                </details>
              )}
              <div className={s.bottom}>
                <span>{c.meta}</span>
                <Link href={c.href} aria-label={c.action + " " + c.name}>
                  {c.action} <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
