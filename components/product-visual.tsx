import Image from "next/image";
import { useState } from "react";
import { Cpu, CircuitBoard, Monitor, MemoryStick, HardDrive, Plug, PcCase, Fan, PanelsTopLeft, Keyboard, Mouse, Headphones, Package } from "lucide-react";
import type { Product } from "@/lib/catalog";

const symbols = {
  CPU:Cpu, Motherboard:CircuitBoard, GPU:Monitor, RAM:MemoryStick, Storage:HardDrive,
  PSU:Plug, Case:PcCase, Cooler:Fan, Fans:Fan, OS:PanelsTopLeft, Monitor, Keyboard,
  Mouse, Headset:Headphones, Prebuilt:PcCase
};

export function ProductVisual({product:p}:{product:Product}) {
  const [failed,setFailed]=useState("");
  const photo=(p.image.startsWith("https://")||p.image.startsWith("/cabinets/")) && p.image!==failed;
  const illustration=p.sample && p.category==="Prebuilt";
  const Icon=symbols[p.category] || Package;
  return <div className={"productvisual"+(photo?" uploaded":"")}>
    {photo ? <Image src={p.image} alt={p.name} fill unoptimized onError={()=>setFailed(p.image)}/> :
      illustration ? <Image src={p.name.toLowerCase().includes("workstation")?"/quanta-hero-2.webp":"/quanta-hero-0.webp"} alt="Illustrative PC setup" fill unoptimized/> :
      <Icon size={68} strokeWidth={1.2} aria-hidden="true"/>}
    {p.sample && <small className="tag">Sample data</small>}
  </div>;
}
