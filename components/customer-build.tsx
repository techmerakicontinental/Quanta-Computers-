"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, ArrowUpRight, ArrowUp } from "lucide-react";
import s from "./customer-build.module.css";
const shots = [
  [
    "Overview",
    "2541",
    "A customer chose a black panoramic case for this build. Through the curved glass, you can see the Radeon card framed by six RGB fans.",
    "Purple lighting inside the black panoramic PC",
  ],
  [
    "Graphics",
    "2527",
    "A SAPPHIRE PULSE AMD Radeon card spans most of the case. Three fans sit directly beneath its heatsink, leaving a clear path for fresh air.",
    "Radeon graphics card above the bottom fans",
  ],
  [
    "Cooling",
    "2530",
    "Braided tubes connect the Thermaltake liquid cooler to a roof-mounted radiator. The round display on the pump shows CPU and GPU temperatures.",
    "Liquid cooling tubes and circular temperature display",
  ],
  [
    "RGB film",
    "",
    "Watch the same build shift from amber to blue and violet. The lighting traces each fan frame and reflects off the curved glass.",
    "Customer PC cycling through RGB colours",
  ],
];
export function CustomerBuild({ builder = false }: { builder?: boolean }) {
  const [index, select] = useState(0),
    [playing, play] = useState(false),
    [visible, show] = useState(false);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => play(!motion.matches);
    sync();
    motion.addEventListener("change", sync);
    const observer = new IntersectionObserver(
      ([entry]) => show(entry.isIntersecting),
      { threshold: 0.2 },
    );
    observer.observe(root.current!);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
    };
  }, []);
  useEffect(() => {
    if (!visible || !playing) return;
    const timer = setInterval(
      () => select((i) => (i + 1) % shots.length),
      8000,
    );
    return () => clearInterval(timer);
  }, [visible, playing, index]);
  const [label, id, copy, alt] = shots[index];
  return (
    <section
      ref={root}
      className={s.feature + " shell"}
      aria-label="Sold customer build"
    >
      <div className={s.stage}>
        {id ? (
          <img
            key={id}
            loading="lazy"
            src={"/afterglow/" + id + ".webp"}
            alt={alt}
            style={{
              objectPosition: ["center bottom", "center 65%", "center 55%"][
                index
              ],
            }}
          />
        ) : (
          visible && (
            <video
              src="/afterglow/rgb.mp4"
              aria-label={alt}
              autoPlay
              muted
              playsInline
              loop
              controls
            />
          )
        )}
        <button
          className={s.toggle}
          aria-label={playing ? "Pause slideshow" : "Start slideshow"}
          onClick={() => play(!playing)}
        >
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
      </div>
      <div className={s.story}>
        <div className={s.tag}>
          Customer build <span>Sold</span>
        </div>
        <h2>Afterglow</h2>
        <div className={s.options}>
          {shots.map(([name], i) => (
            <button
              key={name}
              aria-pressed={index === i}
              onClick={() => {
                select(i);
                play(false);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <p key={label}>{copy}</p>
        {builder ? (
          <a href="#configure-pc">
            Choose your parts <ArrowUp size={18} />
          </a>
        ) : (
          <Link href="/pc-builder">
            Build a similar PC <ArrowUpRight size={18} />
          </Link>
        )}
      </div>
    </section>
  );
}
