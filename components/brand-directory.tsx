"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import logos from "@/lib/brand-logos.json";
import styles from "./brand-directory.module.css";

export function BrandDirectory({
  brands,
  searchable = false,
}: {
  brands: { name: string; count: number }[];
  searchable?: boolean;
}) {
  const [query, setQuery] = useState("");
  const normalize = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");
  const shown = brands.filter((b) =>
    normalize(b.name).includes(normalize(query)),
  );
  return (
    <>
      {searchable && (
        <div className={styles.tools}>
          <label>
            <Search size={18} />
            <input
              type="search"
              aria-label="Search brands"
              placeholder="Search brands"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <span role="status">
            {shown.length} {shown.length === 1 ? "brand" : "brands"}
          </span>
        </div>
      )}
      <div className={styles.grid}>
        {shown.map(({ name, count }) => {
          const logo = logos[name as keyof typeof logos];
          return (
            <Link
              href={"/shop?brand=" + encodeURIComponent(name)}
              className={styles.card}
              key={name}
            >
              <span
                className={styles.logo}
                style={{ background: logo?.[1] ? "#161e54" : "white" }}
              >
                {logo ? (
                  <Image
                    unoptimized
                    src={"/brands/" + logo[0]}
                    alt=""
                    width={144}
                    height={58}
                  />
                ) : name === "Quanta Computures" ? (
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: 17,
                      letterSpacing: "-.06em",
                      lineHeight: 1.1,
                    }}
                  >
                    <b style={{ color: "#345cff" }}>Q</b>UANTA{" "}
                    <span style={{ fontWeight: 400, color: "#58728a" }}>
                      COMPUTURES
                    </span>
                  </span>
                ) : (
                  <b>{name}</b>
                )}
              </span>
              <span className={styles.caption}>
                <span>
                  {name}
                  <small>
                    {count} {count === 1 ? "product" : "products"}
                  </small>
                </span>
                <ArrowUpRight size={17} />
              </span>
            </Link>
          );
        })}
      </div>
      {!shown.length && (
        <p>
          No brands found.{" "}
          <button type="button" onClick={() => setQuery("")}>
            Clear search
          </button>
        </p>
      )}
    </>
  );
}
