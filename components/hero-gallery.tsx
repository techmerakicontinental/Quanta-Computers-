"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const slides = [
  "Black gaming tower with amber cooling fans",
  "Blue-lit liquid cooling system and memory",
  "Gaming desk with curved display and custom PC",
];

export function HeroGallery() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const start = useRef(0);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlaying(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      if (!document.hidden && !document.querySelector(".quanta-intro,dialog[open]")) {
        setIndex(i => (i + 1) % slides.length);
      }
    }, 5500);
    return () => clearInterval(timer);
  }, [playing]);

  function choose(next: number) {
    setPlaying(false);
    setIndex((next + slides.length) % slides.length);
  }

  return <div className="pc-gallery" role="region" aria-label="Custom PC showcase"
    onTouchStart={e => { start.current = e.touches[0].clientX; }}
    onTouchEnd={e => {
      const delta = start.current - e.changedTouches[0].clientX;
      if (Math.abs(delta) > 45) choose(index + Math.sign(delta));
    }}>
    <div className="pc-track" style={{transform: "translateX(-" + index * 100 + "%)"}}>
      {slides.map((alt, i) => <Image key={alt} src={"/quanta-hero-" + i + ".webp"}
        width={887} height={585} alt={alt} priority={i === 0} unoptimized aria-hidden={index !== i}/>)}
    </div>
    <div className="pc-controls">
      {slides.map((alt, i) => <button key={alt} aria-label={alt} aria-pressed={index === i} onClick={() => choose(i)}/>)}
      <button aria-label={playing ? "Pause slideshow" : "Play slideshow"} onClick={() => setPlaying(!playing)}>
        {playing ? <Pause size={15}/> : <Play size={15}/>}
      </button>
    </div>
  </div>;
}
