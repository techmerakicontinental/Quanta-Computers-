"use client";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource-variable/space-grotesk";
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {ArrowRight,Box,ChevronRight,Rotate3D,Pause,Play,RotateCcw} from 'lucide-react';
import {useState,useEffect,useRef,useMemo} from 'react';
import type {starters} from '@/lib/starters';

const Viewer=dynamic(()=>import('./mesh-viewer'),{ssr:false});
const noop=()=>{};
export function HeroGallery({builds}:{builds:ReturnType<typeof starters>}){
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
  return <section className="qstage" data-preview={!!build&&ready}>
    <img className="current" src="/quanta-hero-0.webp" alt="Custom PC with amber cooling fans"/>
    <div className="shell qinner">
      <div className="qcopy">
        <small>Custom PC studio</small>
        <h1>Your PC. <br/><span>Your rules.</span></h1>
        <p>Pick your parts, check compatibility and preview your custom PC in 3D.</p>
        {build&&<div className="qsummary" aria-live="polite" key={key}>
          <strong>₹{build.total.toLocaleString('en-IN')}</strong> · {build.parts.length} parts {build.parts.some(p=>p.sample)&&'· Sample build'}<br/>{build.parts[0].name.replace(' Processor','')} + {build.parts[2].name}
        </div>}
        <div className="qlinks">
          <Link href={build?'/pc-builder?starter='+build.key:'/pc-builder'}>{build?'Customize build':'Build your PC'}<ArrowRight size={17}/></Link>
          <Link href="/custom-pcs">Prebuilt PCs</Link>
        </div>
      </div>
      {!build&&<div className="qpoints">
          {['Cooler','GPU','Fans'].map((part,i)=><Link key={part} href={'/shop?category='+part} aria-label={"Shop "+["CPU coolers","graphics cards","case fans"][i]} className={'pin pin'+i}><span>+</span><b>{['CPU cooling','Graphics cards','Case fans'][i]}</b></Link>)}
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
       <div className="docklabel"><Box size={25}/><div>Choose a starting point<small>Interactive 3D builder</small></div></div>
       {builds.length>0&&<div className="qtabs" role="group" aria-label="Choose a starting build">
          <button aria-pressed={!build} onClick={()=>{select('');setReady(false)}}><Box size={22}/><span>From scratch<em>Choose every part</em></span><ChevronRight size={17}/></button>
          {builds.map(b=><button key={b.key} aria-pressed={b===build} onClick={()=>{select(b.key);angle.current=31;stage.current?.dispatchEvent(new Event('quanta-rotate'))}}><img alt="" src={"/parts/"+b.parts[0].slug+".webp"}/><span>{b.key==='amd'?'AMD':'Intel'}<em>{b.parts[0].name.replace(' Processor','')}</em></span><Rotate3D size={19}/></button>)}
        </div>}
        
       <a href="#pc-inquiry">Help me choose <ArrowRight size={16}/></a>
      </div>
  </section>
}
