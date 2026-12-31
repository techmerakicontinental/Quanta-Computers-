"use client";
import dynamic from "next/dynamic";
const MeshViewer=dynamic(()=>import("./mesh-viewer"),{ssr:false});
import {useEffect,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,Pause,Play,RotateCcw} from "lucide-react";
import "./case-viewer.css";

const references:Record<string,string>={
  "ryzen-7-7800x3d": "Ryzen 7 7800X3D",
  "core-i7-14700k": "Core i7-14700K",
  "geforce-rtx-4070-super": "RTX 4070 SUPER Founders Edition",
  "radeon-rx-7800-xt": "RX 7800 XT reference card",
  "b650-wifi-motherboard": "B650 Gaming Plus WiFi",
  "z790-wifi-motherboard": "Prime Z790-P WiFi",
  "32gb-ddr5-6000": "Vengeance CMK32GX5M2B6000C36",
  "1tb-nvme-ssd": "980 PRO 1TB",
  "2tb-sata-hard-drive": "BarraCuda ST2000DM008",
  "850w-gold-psu": "MWE Gold 850 V2",
  "dual-tower-air-cooler": "AK620",
  "120mm-pwm-case-fan": "P12 PWM"
};
function Rotor(){
  return <div className="qc-fan"><div>{Array.from({length:9},(_,i)=>
    <i key={i} style={{transform:"rotate("+i*40+"deg)"}}/>)}</div></div>;
}

import type { Category, Product } from "@/lib/catalog";

type Build = Partial<Record<Category,Product>>;
type PreviewProps = {parts:Build; active:Category};

function Chassis({parts,active}:PreviewProps){
  const {CPU, GPU, RAM, Motherboard, Storage, Cooler, PSU, OS, Case:cabinet, Fans}=parts;
  const label=(p:Product)=>p.name.toLowerCase().includes(p.brand.toLowerCase())?p.name:p.brand+" "+p.name;
  const liquid=Cooler && /liquid|aio|water/i.test(Cooler.name);
  const fanCount=Number(Fans?.name.match(/([1-3])\s*(?:pack|x|fans)/i)?.[1]??1);
  const length=GPU?.compatibility?.gpuLengthMm;
  const selected=(slot:Category)=>slot===active&&parts[slot]?"qc-lit":"";
  return <div className="qc-rotor" aria-hidden="true" data-case={cabinet?.id} data-light={/white|snow/i.test(cabinet?.name??"")}>
    <div className="qc-panel qc-window">
      <div className="qc-tray"/>
      {Motherboard&&<div className={"qc-mainboard "+selected("Motherboard")} data-part={Motherboard.id}>
        <small>{label(Motherboard)}</small>
      </div>}
      {Fans&&<div className={"qc-exhaust "+selected("Fans")} data-part={Fans.id}><Rotor/></div>}
      {CPU&&<div className={"qc-chip "+selected("CPU")} data-part={CPU.id}>
        <strong>{CPU.brand}</strong><small>{CPU.name.replace(CPU.brand,"")}</small>
      </div>}
      {Cooler&&<div className={"qc-cooling "+selected("Cooler")} key={Cooler.id} data-part={Cooler.id}>
        {liquid?<><div className="qc-tubes"/><b>{Cooler.brand}</b></>:<Rotor/>}
      </div>}
      {RAM&&<div className={"qc-memory "+selected("RAM")} data-part={RAM.id}>
        <i/><i/><small>{RAM.name.match(/\d+\s*GB/i)?.[0]||RAM.brand}</small>
      </div>}
      {Storage&&<div className={"qc-drive "+selected("Storage")} data-part={Storage.id}>{label(Storage)}</div>}
      {GPU&&<div className={"qc-graphics "+selected("GPU")} data-part={GPU.id}
        style={{width:length?Math.min(240,Math.max(152,length*.72)):230}}>{label(GPU)}</div>}
      {PSU&&<div className={"qc-shroud "+selected("PSU")} data-part={PSU.id}>{PSU.brand} {PSU.compatibility?.wattage?PSU.compatibility.wattage+" W":PSU.name}</div>}
      {OS&&<div className={"qc-license "+selected("OS")} data-part={OS.id}>{OS.name}</div>}
      <div className="qc-glass"/>
    </div>
    <div className="qc-panel qc-front">
      {cabinet&&<strong data-part={cabinet.id}>{cabinet.brand}</strong>}
      {Array.from({length:3},(_,i)=>Fans&&i<fanCount-1?<Rotor key={i}/>:<div className="qc-grille" key={i}/>)}
    </div>
    <div className="qc-panel qc-rear">
      {Motherboard&&<div className="qc-ports"/>}
      {Fans?<Rotor/>:<div className="qc-grille"/>}
      <div className="qc-slots"/>{PSU&&<div className="qc-supply"/>}
    </div>
    <div className="qc-panel qc-back"><b>{cabinet?.brand||"Q"}</b></div>
    <div className="qc-panel qc-top"><i/></div>
    <div className="qc-panel qc-base"/>
    {[0,180].map(angle=><div key={angle} className="qc-feet" style={{transform:"rotateY("+angle+"deg) translateZ(54px)"}}/>)}
  </div>;
}
export function CaseViewer({parts,active,onPick}:PreviewProps & {onPick:(key:string)=>void}){
  const [detail,setDetail]=useState<Category>();
  const canInspect=parts[active]&&active!=="Case"&&active!=="OS";
  const reference=parts[active]?.sample&&references[parts[active].slug];
  const focus=canInspect&&detail===active?active:undefined;
  const [cad,setCad]=useState(false);
  const [ready,setReady]=useState(false);
  const scene=useRef<HTMLDivElement>(null);
  const drag=useRef<number|null>(null);
  const previous=useRef(parts);
  const angle=useRef(26);
  const [play,setPlay]=useState(false);
  useEffect(()=>setDetail(undefined),[active]);
  const [visible,setVisible]=useState(false);
  const [loadMesh,setLoadMesh]=useState(false);
  const checked=useRef(false);
  useEffect(()=>{
    if(!visible || checked.current)return;
    checked.current=true;
    try {
      const gl=document.createElement("canvas").getContext("webgl2");
      if(!gl)return;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      setLoadMesh(true);
    } catch { /* Keep the lightweight chassis on unsupported devices. */ }
  },[visible]);

  useEffect(()=>{
    if(previous.current===parts)return;
    previous.current=parts;
    setPlay(false);
    if(Math.cos(angle.current*Math.PI/180)<0.65)rotate(26-angle.current);
  },[parts,play]);

  function rotate(degrees:number){
    angle.current=(angle.current+degrees)%360;
    scene.current?.style.setProperty("--turn",angle.current+"deg");
    scene.current?.dispatchEvent(new Event("quanta-rotate"));
  }
  function manual(delta:number){
    setPlay(false);
    rotate(delta);
  }
  useEffect(()=>{
    const el=scene.current!;
    const resize=new ResizeObserver(()=>{
      el.style.setProperty("--scale",String(Math.min(el.clientWidth/402,el.clientHeight/424,1.55)));
    });
    resize.observe(el);
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
    observer.observe(el);
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    setPlay(false);
    const stop=()=>setPlay(false);
    motion.addEventListener("change",stop);
    return ()=>{resize.disconnect();observer.disconnect();motion.removeEventListener("change",stop)};
  },[]);
  useEffect(()=>{
    if(!play||!visible)return;
    let frame=0,last=performance.now();
    function tick(now:number){
      if(drag.current===null)rotate(Math.min(60,now-last)*.012);
      last=now;
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[play,visible]);

  return <section className="qc-viewer" aria-label="Interactive PC preview" data-running={play&&visible}>
    <div className="qc-title"><small>QUANTA CUSTOM SERIES</small>{focus?<h2 className="qc-model">{parts[focus]?.brand} · {parts[focus]?.name}</h2>:parts.Case?<h2 className="qc-model">{parts.Case.name}</h2>:<h2>Build your <em>dream PC.</em></h2>}</div>
    <div ref={scene} className="qc-scene" tabIndex={0} role="group"
      aria-label="3D tower. Drag horizontally or press left and right arrows to rotate."
      onKeyDown={e=>{
        if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();manual(e.key==="ArrowRight"?-15:15)}
      }}
      onPointerDown={e=>{
        if(!e.isPrimary||e.button!==0)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current=e.clientX;
        setPlay(false);
      }}
      onPointerMove={e=>{
        if(!e.isPrimary||drag.current===null)return;
        rotate((drag.current-e.clientX)*360/e.currentTarget.clientWidth);
        drag.current=e.clientX;
      }}
      onLostPointerCapture={()=>{drag.current=null}}>
      {!focus&&<div className="qc-platform"/>}
      {loadMesh && <MeshViewer focus={focus} onCad={setCad} inspectCPU={active==="CPU"} onPick={onPick} parts={parts} angle={angle} playing={play&&visible} onReady={setReady}/>}
      {!ready&&<div className="qc-tilt"><Chassis parts={parts} active={active}/></div>}
    </div>
    {ready&&canInspect&&<button className="qc-inspect" onClick={()=>{setDetail(focus?undefined:active);manual(26-angle.current)}}>{focus?"Back to build":"Inspect part"}</button>}
    <div className="qc-controls">
      <p>{focus?"Drag to rotate · Illustrative component design":"Drag to rotate · Tap a fitted part to change it"}</p>
      <div>
        <button aria-label="Rotate left" onClick={()=>manual(30)}><ChevronLeft/></button>
        <button onClick={()=>setPlay(!play)}>{play?<Pause/>:<Play/>}{play?"Pause":"Auto rotate"}</button>
        <button onClick={()=>manual(32-angle.current)}><RotateCcw/>Reset</button>
        <button aria-label="Rotate right" onClick={()=>manual(-30)}><ChevronRight/></button>
      </div>
      <small role="status">{Object.keys(parts).length} selected · {parts[active]?.name??"Choose a component"}<br/>{focus?(reference?"Reconstruction based on "+reference+" · Finish may vary":"Illustrative component · Finish may vary"):ready&&cad?(parts.Case?.id==="tpcb-cab-29691"?"Lian Li A3 CAD · Recreated wood and glass panels · Illustrative part positions":"Lian Li CAD · Illustrative finish and component positions"):ready?(parts.Case?"Photo-based 3D approximation · Check cabinet photos for exact details":"Illustrative 3D preview"):"Illustrative preview"}{active==="CPU"&&parts.CPU&&parts.Cooler?" · Cooler hidden to show CPU":""}</small>
    </div>
  </section>;
}
