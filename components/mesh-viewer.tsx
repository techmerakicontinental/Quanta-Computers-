"use client";
import * as T from "three";
import {useEffect,useRef,useState,type RefObject} from "react";
import {assemble,disposeObject,spec,type Assembly} from "./pc-mesh";

function setup(canvas:HTMLCanvasElement,angle:RefObject<number>,onCad:(value:boolean)=>void){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const camera=new T.PerspectiveCamera(32,1,1,6000);
  const scene=new T.Scene();
  scene.add(new T.HemisphereLight(0xffffff,0xbba195,1.65));
  for(const [x,y,z,color,power] of [[400,380,600,0xfff8f3,1.85],[-350,480,220,0xe1ecff,2.6],[450,100,-250,0xffdec0,1.5]]){
    const light=new T.DirectionalLight(color,power);
    light.position.set(x,y,z);scene.add(light);
  }
  let build:ReturnType<typeof assemble>|undefined;
  let generation=0;
  let fitted:{file:string;model:T.Group;scale:T.Vector3}|undefined;
  function alignTray(file:string){
    if(!build)return;
    const dual=/28974|29399|28968|28830/.test(file);
    const shift=dual?102:file.includes("28688")?45:0;
    for(const [key,node] of build.mount){
      if(["Motherboard","CPU","RAM","Cooler"].includes(key)||(key==="Storage"&&node.position.z<0)){
        node.position.z+=shift;
        if(dual&&key==="Cooler")node.scale.z=.84;
      }
      if(dual&&key==="GPU")node.position.z+=40;
      if(dual&&key==="PSU"){node.position.z=-91;node.scale.z=.56}
    }
  }
  let focus:keyof Assembly|undefined;
  const pivot=new T.Group();
  scene.add(pivot);
  function inspect(key?:keyof Assembly){
    focus=key;
    draw();
  }
  function draw(){
    if(!build)return;
    build.root.rotation.y=-angle.current*Math.PI/180;
    const target=focus&&build.mount.get(focus);
    if(!target){renderer.render(scene,camera);return}
    // Inspect the fitted geometry at its original aspect ratio without the cabinet scale.
    const position=target.position.clone(),scale=target.scale.clone();
    pivot.rotation.set(0,0,0);
    pivot.scale.setScalar(1);
    pivot.updateMatrixWorld(true);
    pivot.add(target);
    target.position.set(0,0,0);target.scale.setScalar(1);
    const bounds=new T.Box3().setFromObject(target);
    target.position.copy(bounds.getCenter(new T.Vector3())).negate();
    const size=bounds.getSize(new T.Vector3());
    pivot.scale.setScalar(475/Math.max(size.length(),1));
    const tilt=focus==="GPU"?-1.35:0;
    pivot.rotation.set(tilt,build.root.rotation.y+(focus==="Fans"?-.95:focus==="RAM"?-.7:0),0,"YXZ");
    build.root.visible=false;
    renderer.render(scene,camera);
    build.root.visible=true;
    build.root.add(target);target.position.copy(position);target.scale.copy(scale);
    build.root.updateMatrixWorld(true);
  }
  const resize=new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.position.set(0,220,1190).multiplyScalar(Math.max(1,.9/camera.aspect));
    camera.lookAt(0,-6,0);camera.updateProjectionMatrix();
    draw();
  });
  resize.observe(canvas);
  function update(parts:Assembly,inspectCPU:boolean){
    const version=++generation;
    if(fitted?.file===spec(parts.Case,"model3d"))fitted.model.removeFromParent();
    else fitted=undefined;
    onCad(!!fitted);
    if(build){scene.remove(build.root);disposeObject(build.root)}
    build=assemble(parts);
    const slots=new Map(Array.from(build.mount,([key,node])=>[key,new T.Box3().setFromObject(node)]));
    if(inspectCPU&&parts.CPU){
      const cooler=build.mount.get("Cooler");
      if(cooler)cooler.visible=false;
    }
    if(fitted){
      const shell=build.mount.get("Case")!;
      shell.children.forEach(c=>c.visible=false);
      shell.add(fitted.model);
      build.root.scale.copy(fitted.scale);
      alignTray(fitted.file);
    }
    scene.add(build.root);
    canvas.dataset.slots=Array.from(build.mount.keys()).join(",");
    canvas.dataset.models=fitted?" Case":"";
    draw();
    for(const [key,mount] of build.mount){
      if(key==="Case"&&fitted)continue;
      const file=spec(parts[key],"model3d");
      const official=key==="Case" && /^lian-li-[0-9]+\.glb$/.test(file);
      if(!/^[a-z0-9_-]+\.glb$/i.test(file))continue;
      void import("three/examples/jsm/loaders/GLTFLoader.js").then(async ({GLTFLoader})=>{
        if(version!==generation)return;
        const manager=new T.LoadingManager();
        const path="/models/"+file;
        manager.setURLModifier(url=>{
          if(url===path||url.startsWith("blob:")||url.startsWith("data:"))return url;
          throw Error("Only self-contained GLBs are supported");
        });
        const model=(await new GLTFLoader(manager).loadAsync(path)).scene;
        if(version!==generation){disposeObject(model);return}
        const bounds=new T.Box3().setFromObject(model);
        const dimensions=bounds.getSize(new T.Vector3());
        const target=slots.get(key)!;
        const size=target.getSize(new T.Vector3());
        const scale=Math.min(size.x/dimensions.x,size.y/dimensions.y,size.z/dimensions.z);
        if(bounds.isEmpty()||!Number.isFinite(scale)||scale<=0){disposeObject(model);return}
        if(official){
          // Map the assembly to the preview frame and correct the parent scale
          // so manufacturer proportions remain intact.
          const parent=mount.parent!;
          const fit=Math.min(480/dimensions.x,470/dimensions.y,305/dimensions.z);
          parent.scale.copy(dimensions).multiplyScalar(fit).divide(size);
          model.scale.copy(size).divide(dimensions);
          model.traverse(node=>{
            if(node instanceof T.Mesh && node.material.transparent)node.material.depthWrite=false;
          });
          fitted={file,model,scale:parent.scale.clone()};
          alignTray(file);
          onCad(true);
        }else model.scale.multiplyScalar(scale);
        model.position.sub(bounds.getCenter(new T.Vector3()).multiply(model.scale));
        model.position.add(target.getCenter(new T.Vector3()).sub(mount.position));
        mount.children.forEach(child=>child.visible=false);mount.add(model);
        canvas.dataset.models+=" "+key;
        draw();
      }).catch(()=>{if(version===generation)console.warn("Using generated geometry for",key)});
    }
  }
  function pick(x:number,y:number){
    if(!build||focus)return;
    const bounds=canvas.getBoundingClientRect();
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*(x-bounds.left)/bounds.width-1,1-2*(y-bounds.top)/bounds.height),camera);
    const hits=ray.intersectObjects([...build.mount.values()],true);
    for(const hit of hits){
      if(hit.object instanceof T.Mesh && hit.object.material.transparent)continue;
      let node:T.Object3D|null=hit.object;
      while(node&&node.visible){
        if(node.parent===build.root)return node.name;
        node=node.parent;
      }
    }
  }
  let frame=0;
  function run(enabled:boolean){
    cancelAnimationFrame(frame);
    let last=performance.now(),previous=NaN;
    function tick(now:number){
      if(now-last>=32 && build){
        for(const rotor of build.rotors)rotor.rotation.z+=Math.min(now-last,80)*.002;
        last=now;draw();previous=angle.current;
      }else if(previous!==angle.current){draw();previous=angle.current}
      frame=requestAnimationFrame(tick);
    }
    if(enabled)frame=requestAnimationFrame(tick);
  }
  return {inspect,pick,update,run,draw,dispose(){
    generation++;cancelAnimationFrame(frame);resize.disconnect();
    if(build)disposeObject(build.root);
    renderer.dispose();
  }};
}

export default function MeshViewer({parts,focus,onCad,inspectCPU,angle,playing,onReady,onPick}:{focus?:keyof Assembly;onCad:(value:boolean)=>void;inspectCPU:boolean;onPick:(key:string)=>void;parts:Assembly;angle:RefObject<number>;playing:boolean;onReady:(ready:boolean)=>void}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const viewer=useRef<ReturnType<typeof setup>|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const el=canvas.current!;
    function fallback(){setFailed(true);onReady(false)}
    try{viewer.current=setup(el,angle,onCad)}catch{fallback();return}
    el.addEventListener("webglcontextlost",fallback);
    onReady(true);
    const redraw=()=>viewer.current?.draw();
    const parent=el.parentElement!;
    parent.addEventListener("quanta-rotate",redraw);
    return ()=>{
      parent.removeEventListener("quanta-rotate",redraw);
      el.removeEventListener("webglcontextlost",fallback);
      viewer.current?.dispose();viewer.current=null;
    };
  },[angle,onReady,onCad]);
  useEffect(()=>{
    const el=canvas.current?.parentElement;
    if(!el||failed)return;
    let start:PointerEvent|undefined;
    function down(e:PointerEvent){if(e.isPrimary&&e.button===0)start=e}
    function up(e:PointerEvent){
      if(start?.pointerId!==e.pointerId)return;
      if(Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<5){
        const hit=viewer.current?.pick(e.clientX,e.clientY);
        if(hit)onPick(hit);
      }
      start=undefined;
    }
    el.addEventListener("pointerdown",down);
    el.addEventListener("pointerup",up);
    return ()=>{el.removeEventListener("pointerdown",down);el.removeEventListener("pointerup",up)};
  },[onPick,failed]);
  useEffect(()=>{viewer.current?.update(parts,inspectCPU)},[parts,inspectCPU]);
  useEffect(()=>{viewer.current?.inspect(focus)},[focus]);
  useEffect(()=>{viewer.current?.run(playing&&!failed)},[playing,failed]);
  return <canvas hidden={failed} className="qc-webgl" ref={canvas} aria-hidden="true"/>;
}
