"use client";
import {useEffect,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,Pause,Play,RotateCcw} from "lucide-react";
import "./case-viewer.css";

function Rotor(){
  return <div className="qc-fan"><div>{Array.from({length:9},(_,i)=>
    <i key={i} style={{transform:"rotate("+i*40+"deg)"}}/>)}</div></div>;
}

function Chassis(){
  return <div className="qc-rotor" aria-hidden="true">
    <div className="qc-panel qc-window">
      <div className="qc-mainboard"><Rotor/><b>Q</b><span/><span/></div>
      <div className="qc-tubes"/>
      <div className="qc-graphics">QUANTA <small>GRAPHICS</small></div>
      <div className="qc-shroud">QUANTA</div>
      <div className="qc-glass"/>
    </div>
    <div className="qc-panel qc-front"><Rotor/><Rotor/><Rotor/></div>
    <div className="qc-panel qc-rear">
      <div className="qc-ports"/><Rotor/>
      <div className="qc-slots"/><div className="qc-supply"/>
    </div>
    <div className="qc-panel qc-back"><b>Q</b></div>
    <div className="qc-panel qc-top"><i/></div>
    <div className="qc-panel qc-base"/>
    {[0,180].map(angle=><div key={angle} className="qc-feet" style={{transform:"rotateY("+angle+"deg) translateZ(54px)"}}/>)}
  </div>;
}

export function CaseViewer(){
  const scene=useRef<HTMLDivElement>(null);
  const drag=useRef<number|null>(null);
  const angle=useRef(32);
  const [play,setPlay]=useState(false);
  const [visible,setVisible]=useState(false);

  function rotate(degrees:number){
    angle.current=(angle.current+degrees)%360;
    scene.current?.style.setProperty("--turn",angle.current+"deg");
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
    setPlay(!motion.matches);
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
    <div className="qc-title"><small>QUANTA CUSTOM SERIES</small><h2>Build your <em>dream PC.</em></h2></div>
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
      <div className="qc-platform"/>
      <div className="qc-tilt"><Chassis/></div>
    </div>
    <div className="qc-controls">
      <p>360° view · Drag or swipe to rotate</p>
      <div>
        <button aria-label="Rotate left" onClick={()=>manual(30)}><ChevronLeft/></button>
        <button onClick={()=>setPlay(!play)}>{play?<Pause/>:<Play/>}{play?"Pause":"Auto rotate"}</button>
        <button onClick={()=>manual(32-angle.current)}><RotateCcw/>Reset</button>
        <button aria-label="Rotate right" onClick={()=>manual(-30)}><ChevronRight/></button>
      </div>
      <small>Illustrative case · Selected parts may look different</small>
    </div>
  </section>;
}
