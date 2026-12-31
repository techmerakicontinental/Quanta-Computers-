"use client";


import {ProductVisual} from './product-visual';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {ArrowRight,Box,ChevronRight,Rotate3D,Pause,Play,RotateCcw} from 'lucide-react';
import {useState,useEffect,useRef,useMemo} from 'react';
import type {Product} from "@/lib/catalog";
import type {starters} from '@/lib/starters';

const Viewer=dynamic(()=>import('./mesh-viewer'),{ssr:false});
const noop=()=>{};
export function HeroGallery({builds,systems=[]}:{systems?:Product[];builds:ReturnType<typeof starters>}){
  const [key,select]=useState('');
  const build=builds.find(b=>b.key===key);
  const parts=useMemo(()=>Object.fromEntries(build?.parts.map(p=>[p.category,p])??[]),[build]);
  const angle=useRef(31),drag=useRef<number|null>(null),stage=useRef<HTMLDivElement>(null);
  const [playing,play]=useState(false),[ready,setReady]=useState(false),[visible,show]=useState(false);
  useEffect(()=>{
    play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    const observer=new IntersectionObserver(([entry])=>show(entry.isIntersecting));
    observer.observe(stage.current!);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!playing||!visible||!ready)return;
    let id=0,last=performance.now();
    function tick(t:number){
      angle.current+=Math.min(t-last,60)*.012;
      last=t;id=requestAnimationFrame(tick);
    }
    id=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(id);
  },[playing,visible,ready]);
  function rotate(n:number){
    play(false);angle.current=n;stage.current?.dispatchEvent(new Event('quanta-rotate'));
  }
  const system=systems.find(p=>p.id===key)??systems[0];
  const Heading=system?"h1":"h2";
  const selected=system??build;
  const number=system?systems.indexOf(system)+1:build?builds.indexOf(build)+2:1;
  return <section className="qstage" data-preview={!!build&&ready}>
    <nav className="substudio"><strong>Quanta / {system?'Prebuilt':'Custom'} PCs</strong><a href="#studio-specs">{system?'All systems':'Compare builds'}</a><Link href={system?'/pc-builder':'/custom-pcs'}>{system?'Build your PC':'Prebuilt PCs'}</Link></nav>
    <div className="shell qinner">
      <div className="orbit" aria-hidden="true"><i>Q</i><i key={number}>{number}</i></div>
      <div className="qcopy" key={number} data-title-size={!system ? undefined : system.name.length > 64 ? "long" : system.name.length > 30 ? "medium" : "short"}>
        <small>QUANTA &nbsp; / &nbsp; {String(number).padStart(2,"0")}{system&&!system.sample?(system.stock>0?" · In stock":" · Out of stock"):""}</small>
        <Heading>{system?system.name.replace(/^Quanta /i,""):build?build.key==="amd"?"AMD":"Intel":"Custom PC"}</Heading>
        {system?<p>{system.sample?'Sample system · ':''}₹{system.price.toLocaleString('en-IN')}</p>:!build&&<p>Choose your hardware and explore your build in 3D.</p>}
        {build&&<div className="qsummary" aria-live="polite" key={key}>
          <strong>₹{build.total.toLocaleString('en-IN')}</strong> · {build.parts.length} parts {build.parts.some(p=>p.sample)&&'· Sample build'}<br/>{build.parts[0].name.replace(' Processor','')} + {build.parts[2].name}
        </div>}
        <div className="qlinks">
          <Link href={system?'/product/'+system.slug:build?'/pc-builder?starter='+build.key:'/pc-builder'}>{system?'View system':build?'Customize build':'Build your PC'}<ArrowRight size={17}/></Link>

        </div>
      </div>
      {!build&&<div className="qpoints">{system?<div className="systemPhoto" key={system.id}><ProductVisual product={system}/></div>:<img className="tower" style={{filter:"hue-rotate("+(218+(number-1)*36)+"deg) brightness(1.28) saturate(.84)"}} key={number} src="/quanta-hero-0.webp" alt="Illustrative custom gaming tower"/>}
          {!system&&<>
          {['Cooler','GPU','Fans'].map((part,i)=><Link key={part} href={'/shop?category='+part} aria-label={"Shop "+["CPU coolers","graphics cards","case fans"][i]} className={'pin pin'+i}><span>+</span><b>{['CPU cooling','Graphics cards','Case fans'][i]}</b></Link>)}</>}
        </div>}
      <div className="qmodel" ref={stage}
        onPointerDown={e=>{if(!ready)return;e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.clientX;play(false)}}
        onLostPointerCapture={()=>{drag.current=null}}
        onPointerMove={e=>{if(drag.current!==null){rotate(angle.current+(drag.current-e.clientX)*.55);drag.current=e.clientX}}}>
        {build&&<Viewer parts={parts} angle={angle} playing={playing&&visible} onReady={setReady} onPick={noop} onCad={noop} inspectCPU={false}/>}
      </div>
      {build&&ready&&<div className="qspin">
        <button aria-label={playing?'Pause rotation':'Rotate build'} onClick={()=>play(!playing)}>{playing?<Pause size={16}/>:<Play size={16}/>}</button>
        360° · Drag to rotate
        <button aria-label="Reset view" onClick={()=>rotate(31)}><RotateCcw size={16}/></button>
      </div>}
    </div>
    <div className="shell dock">
       {system?<div className="qtabs preselect">{systems.map(p=><button key={p.id} title={p.name} aria-pressed={p===selected} onClick={()=>select(p.id)}><span className="systemLabel">{p.name.replace(/^Quanta /i,"")}</span></button>)}</div>:<>
       <div className="docklabel"><Box size={25}/><div>Choose a starting point<small>Interactive 3D builder</small></div></div>
       {builds.length>0&&<div className="qtabs" role="group" aria-label="Choose a starting build">
          <button aria-pressed={!build} onClick={()=>{select('');setReady(false)}}><Box size={22}/><span>From scratch<em>Choose every part</em></span><ChevronRight size={17}/></button>
          {builds.map(b=><button key={b.key} aria-pressed={b===build} onClick={()=>{select(b.key);angle.current=31;stage.current?.dispatchEvent(new Event('quanta-rotate'))}}><img alt="" src={"/parts/"+b.parts[0].slug+".webp"}/><span>{b.key==='amd'?'AMD':'Intel'}<em>{b.parts[0].name.replace(' Processor','')}</em></span><Rotate3D size={19}/></button>)}
        </div>}

       <a href="#pc-inquiry">Help me choose <ArrowRight size={16}/></a></> }
      </div>
  </section>
}
