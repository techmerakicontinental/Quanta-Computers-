"use client";

import Link from "next/link";
import {ArrowRight,ChevronLeft,ChevronRight} from "lucide-react";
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
      if (!document.querySelector(".qstage:focus-within") && !document.hidden && !document.querySelector(".quanta-intro,dialog[open]")) {
        setIndex(i => (i + 1) % slides.length);
      }
    }, 8000);
    return () => clearInterval(timer);
  }, [playing]);

  function choose(next: number) {
    setPlaying(false);
    setIndex((next + slides.length) % slides.length);
  }


  const [tag,title,accent,body,cta,url]=[
    ["Custom PC builder","Build your","dream PC.","Choose your components, check compatibility and see your build take shape in 3D.","Build your PC","/pc-builder"],
    ["Components","Upgrade your","hardware.","Explore processors, graphics cards and cooling for your next upgrade.","Shop components","/shop"],
    ["Prebuilt PCs","Find your","next setup.","Compare complete systems for gaming, streaming and creative work.","Browse prebuilt PCs","/custom-pcs"]
  ][index];
  return <section className="qstage" aria-label="PC showcase"
    onTouchStart={e=>{start.current=e.touches[0].clientX}}
    onTouchEnd={e=>{const dx=start.current-e.changedTouches[0].clientX;if(Math.abs(dx)>50)choose(index+Math.sign(dx))}}>
    {slides.map((alt,i)=><Image key={alt} className={index===i?"current":""} src={"/quanta-hero-"+i+".webp"} width={887} height={585} alt={alt} priority={!i} unoptimized aria-hidden={index!==i}/>)}
    <div className="shell qinner">
      <div key={tag} className="qcopy">
        <small>{tag}</small>
        <h1>{title}<br/><span>{accent}</span></h1>
        <p>{body}</p>
      </div>
      <div className="qlinks">
        <Link href={url}>{cta}<ArrowRight size={18}/></Link>
        {index===0?<Link href="/shop">Shop components</Link>:<Link href="#pc-inquiry">Get advice</Link>}
      </div>
      <div className="qrail">
        <b>0{index+1}</b>
        {slides.map((alt,i)=><button key={alt} aria-label={alt} aria-pressed={index===i} onClick={()=>choose(i)}/>)}
        03
        <button aria-label={playing?"Pause slideshow":"Play slideshow"} onClick={()=>setPlaying(!playing)}>{playing?<Pause size={14}/>:<Play size={14}/>}</button>
        <button aria-label="Previous slide" onClick={()=>choose(index-1)}><ChevronLeft/></button>
        <button aria-label="Next slide" onClick={()=>choose(index+1)}><ChevronRight/></button>
      </div>
    </div>
  </section>;
}
