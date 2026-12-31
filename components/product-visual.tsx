"use client";
import Image from "next/image";
import { useState } from "react";
import { Cpu, CircuitBoard, Monitor, MemoryStick, HardDrive, Plug, PcCase, Fan, PanelsTopLeft, Keyboard, Mouse, Headphones, Package } from "lucide-react";
import type { Product } from "@/lib/catalog";

const renders = new Set(["core-i7-14700k","ryzen-7-7800x3d","z790-wifi-motherboard","b650-wifi-motherboard","radeon-rx-7800-xt","geforce-rtx-4070-super","32gb-ddr5-6000","2tb-sata-hard-drive","1tb-nvme-ssd","850w-gold-psu","dual-tower-air-cooler","120mm-pwm-case-fan"]);
const symbols = {
  CPU:Cpu, Motherboard:CircuitBoard, GPU:Monitor, RAM:MemoryStick, Storage:HardDrive,
  PSU:Plug, Case:PcCase, Cooler:Fan, Fans:Fan, OS:PanelsTopLeft, Monitor, Keyboard,
  Mouse, Headset:Headphones, Prebuilt:PcCase
};

export function ProductVisual({product:p}:{product:Product}) {
  const [failed,setFailed]=useState("");
  const photo=(p.image.startsWith("https://")||p.image.startsWith("/cabinets/")||p.image.startsWith("/catalog/")) && p.image!==failed;
  const note=photo && p.photoNotes?.[p.image];
  const illustration=p.sample && p.category==="Prebuilt";
  const Icon=symbols[p.category] || Package;
  return <div className={"productvisual"+(photo?" uploaded":"")}>
    {photo ? <Image src={p.image} alt={note ? "Representative photo: "+note : p.name} fill unoptimized onError={()=>setFailed(p.image)}/> :
      p.sample && renders.has(p.slug) ? <Image src={"/parts/"+p.slug+".webp"} alt={p.name+" illustration"} fill style={{objectFit:"contain",padding:24}}/> :
      illustration ? <Image src={p.name.toLowerCase().includes("workstation")?"/quanta-hero-2.webp":"/quanta-hero-0.webp"} alt="Illustrative PC setup" fill unoptimized/> :
      <Icon size={68} strokeWidth={1.2} aria-hidden="true"/>}
    {note && <small title={note} style={{position:"absolute",bottom:6,left:6,zIndex:2,padding:"3px 7px",background:"#191919",color:"white",borderRadius:4,fontSize:11}}>Representative photo</small>}
    {p.sample && <small className="tag">Sample data</small>}
  </div>;
}
