"use client";
import Link from "next/link";
import Image from "next/image";
import {ArrowRight,ChevronLeft,ChevronRight,Pause,Play} from "lucide-react";
import {useEffect,useRef,useState} from "react";

const campaigns=[
 {image:"/studio-desk.webp",label:"Custom gaming PCs",title:"POWER YOUR",accent:"NEXT BUILD.",copy:"Start with a processor, pair it with a GPU and see your PC come together in 3D.",cta:"Start building",href:"#build-studio"},
 {image:"/studio-gear.webp",label:"Gaming peripherals",title:"MAKE EVERY",accent:"INPUT COUNT.",copy:"Find a keyboard, mouse and headset to finish your setup.",cta:"Explore accessories",href:"#gear"}
];
export function StoreCampaign({gear}:{gear:boolean}){
 const [index,setIndex]=useState(0);
 const [running,setRunning]=useState(false);
 const start=useRef(0);
 const current=campaigns[index];
 useEffect(()=>{
   const motion=matchMedia("(prefers-reduced-motion: reduce)");
   const update=()=>setRunning(!motion.matches);
   update();motion.addEventListener("change",update);
   return ()=>motion.removeEventListener("change",update);
 },[]);
 useEffect(()=>{
   if(!gear||!running)return;
   const timer=setInterval(()=>{
     if(!document.hidden&&!document.querySelector('dialog[open],.quanta-intro,.campaign:focus-within,.campaign:hover'))setIndex(i=>1-i);
   },8500);
   return ()=>clearInterval(timer);
 },[gear,running]);
 function select(i:number){setRunning(false);setIndex(i)}
 return <section className="campaign" aria-label="Store highlights"
 onTouchStart={e=>{start.current=e.touches[0].clientX}}
 onTouchEnd={e=>{if(gear&&Math.abs(e.changedTouches[0].clientX-start.current)>55)select(1-index)}}>
   {campaigns.slice(0,gear?2:1).map((c,i)=><Image key={c.image} className={i===index?"show":""} src={c.image} alt="" fill unoptimized priority={i===0}/>)}
   <div className="campaignCopy" key={index}>
     <small>{current.label}</small><h1>{current.title} <span>{current.accent}</span></h1><p>{current.copy}</p>
     <div className="campaignLinks"><Link href={current.href}>{current.cta}<ArrowRight size={18}/></Link><Link href="/shop">Shop hardware</Link><a href="#pc-inquiry">Get a quote</a></div>
   </div>
   {gear&&<div className="campaignControls">
     <button aria-label="Previous banner" onClick={()=>select(1-index)}><ChevronLeft/></button>
     {campaigns.map((c,i)=><button key={c.label} aria-label={c.label} aria-pressed={i===index} onClick={()=>select(i)}/>)}
     <button aria-label="Next banner" onClick={()=>select(1-index)}><ChevronRight/></button>
     <button aria-label={running?"Pause banners":"Play banners"} onClick={()=>setRunning(!running)}>{running?<Pause size={15}/>:<Play size={15}/>}</button>
   </div>}
 </section>
}
