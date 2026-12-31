"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ArrowUp, Volume2, VolumeX } from "lucide-react";
import s from "./customer-build.module.css";
const shots = [
  [
    "Film",
    "",
    "Take a closer look at Afterglow, from the Radeon heatsink and liquid cooler to the six fans lighting up behind curved glass.",
    "Afterglow customer PC film",
  ],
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
];
export function CustomerBuild({ builder = false }: { builder?: boolean }) {
  const [index, select] = useState(0),
    [autoplay, setAutoplay] = useState(false),
    [visible, show] = useState(false);
  const film = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setAutoplay(!motion.matches);
    sync();
    motion.addEventListener("change", sync);
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(exitTimer);
        if (entry.isIntersecting) {
          show(true);
          return;
        }
        exitTimer = setTimeout(() => {
          show(false);
          setMuted(true);
        }, 350);
      },
      { threshold: 0 },
    );
    observer.observe(root.current!);
    return () => {
      clearTimeout(exitTimer);
      observer.disconnect();
      motion.removeEventListener("change", sync);
    };
  }, []);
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
                index - 1
              ],
            }}
          />
        ) : !visible ? (
          <img loading="lazy" src="/afterglow/poster.webp" alt={alt} />
        ) : (
          <>
            {" "}
            <video
              ref={film}
              onVolumeChange={(e) =>
                setMuted(e.currentTarget.muted || e.currentTarget.volume === 0)
              }
              src="/afterglow/afterglow-sound.mp4"
              poster="/afterglow/poster.webp"
              aria-label={alt}
              autoPlay={autoplay}
              muted={muted}
              playsInline
              loop={autoplay}
              controls
            />
            <button
              className={s.sound}
              onClick={(event) => {
                event.stopPropagation();
                const v = film.current;
                if (!v) return;
                if (!v.volume) v.volume = 1;
                v.muted = !muted;
                setMuted(v.muted);
                if (muted && v.paused) void v.play().catch(() => {});
              }}
            >
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
              {muted ? "Unmute" : "Mute"}
            </button>
          </>
        )}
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
                if (index !== i) setMuted(true);
                select(i);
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
