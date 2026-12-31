"use client";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const campaigns = [
  {
    image: "/afterglow/poster.webp",
    label: "Custom gaming PCs",
    title: "POWER YOUR",
    accent: "NEXT BUILD.",
    copy: "Discover premium computer components, custom PCs and performance systems designed around your needs.",
    cta: "Build your PC",
    href: "/pc-builder",
  },
  {
    image: "/studio-gear.webp",
    label: "Gaming peripherals",
    title: "MAKE EVERY",
    accent: "INPUT COUNT.",
    copy: "Find a keyboard, mouse and headset to finish your setup.",
    cta: "Explore accessories",
    href: "#gear",
  },
];
export function StoreCampaign({ gear }: { gear: boolean }) {
  const [index, setIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const start = useRef(0);
  const film = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const video = film.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const video = film.current;
    if (!video) return;
    function sync() {
      if (!video) return;
      if (running && visible && !index && !document.hidden)
        void video.play().catch(() => {});
      else video.pause();
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [running, index, visible]);
  const current = campaigns[index];
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setRunning(!motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!visible || !gear || !running) return;
    const timer = setInterval(
      () => {
        if (
          !document.hidden &&
          !document.querySelector(
            "dialog[open],.quanta-intro,.campaign:focus-within,.campaign:hover",
          )
        )
          setIndex((i) => 1 - i);
      },
      index === 0 ? 25000 : 8500,
    );
    return () => clearInterval(timer);
  }, [gear, running, index, visible]);
  function select(i: number) {
    setRunning(false);
    setIndex(i);
  }
  return (
    <section
      className="campaign cinema"
      aria-label="Store highlights"
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (gear && Math.abs(e.changedTouches[0].clientX - start.current) > 55)
          select(1 - index);
      }}
    >
      <video
        ref={film}
        className={index === 0 ? "show" : ""}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        poster={campaigns[0].image}
        src="/afterglow/hero.mp4"
      />
      {gear && (
        <Image
          src={campaigns[1].image}
          className={index === 1 ? "show" : ""}
          alt=""
          fill
          unoptimized
        />
      )}
      <div className="campaignCopy" key={index}>
        <small>{current.label}</small>
        <h1>
          {current.title} <span>{current.accent}</span>
        </h1>
        <p>{current.copy}</p>
        <div className="campaignLinks">
          <Link href={current.href}>
            {current.cta}
            <ArrowRight size={18} />
          </Link>
          <Link href="/shop">Shop components</Link>
          <a href="#pc-inquiry">Get a quote</a>
        </div>
      </div>
      <div className="campaignControls">
        {gear && (
          <>
            <button
              aria-label="Previous banner"
              onClick={() => select(1 - index)}
            >
              <ChevronLeft />
            </button>
            {campaigns.map((c, i) => (
              <button
                key={c.label}
                aria-label={c.label}
                aria-pressed={i === index}
                onClick={() => select(i)}
              />
            ))}
            <button aria-label="Next banner" onClick={() => select(1 - index)}>
              <ChevronRight />
            </button>
          </>
        )}
        <button
          aria-label={running ? "Pause banners" : "Play banners"}
          onClick={() => setRunning(!running)}
        >
          {running ? <Pause size={15} /> : <Play size={15} />}
        </button>
      </div>
    </section>
  );
}
