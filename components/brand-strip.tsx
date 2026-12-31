"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import {
  ArrowUpRight,
  Pause,
  Play,
  GitCompareArrows,
  Layers,
  MonitorPlay,
  MessagesSquare,
} from "lucide-react";
import s from "./brand-strip.module.css";

const benefits = [
  [
    GitCompareArrows,
    "Compare parts",
    "Check prices and specs for up to three products side by side.",
    "/shop",
  ],
  [
    Layers,
    "Check compatibility",
    "See which parts work together when matching specs are available.",
    "/pc-builder",
  ],
  [
    MonitorPlay,
    "See a finished PC",
    "Watch our Afterglow build and explore close-ups of the hardware.",
    "#customer-build",
  ],
  [
    MessagesSquare,
    "Ask for a quote",
    "Share your budget and the games or apps you use most.",
    "#pc-inquiry",
  ],
] as const;

export function BrandStrip({
  brands,
  total,
}: {
  brands: { name: string; file: string; dark: boolean }[];
  total: number;
}) {
  const [paused, setPaused] = useState(false);
  return (
    <section className={s.band} aria-label="Brands and shopping tools">
      {brands.length > 0 && (
        <>
          <div className={s.heading}>
            <h2>Hardware brands</h2>
            <Link href="/brands">
              View all {total}
              <ArrowUpRight size={15} />
            </Link>
            <button
              aria-label={paused ? "Play brand strip" : "Pause brand strip"}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          </div>
          <div className={s.rail} data-paused={paused}>
            <div className={s.track}>
              {[0, 1].map((copy) => (
                <div key={copy} className={s.row} aria-hidden={copy === 1}>
                  {brands.map(({ name, file, dark }) => (
                    <Link
                      key={name}
                      tabIndex={copy ? -1 : 0}
                      href={"/shop?brand=" + encodeURIComponent(name)}
                      prefetch={false}
                    >
                      <Image
                        src={"/brands/" + file}
                        loading="eager"
                        unoptimized
                        alt={name}
                        width={110}
                        height={40}
                        className={dark ? s.dark : undefined}
                      />
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      <div className={s.benefits}>
        {benefits.map(([Icon, title, copy, url]) => (
          <Link href={url} key={title}>
            <Icon size={23} strokeWidth={1.7} />
            <div>
              <strong>{title}</strong>
              <p>{copy}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
