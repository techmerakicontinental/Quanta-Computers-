import profiles from "@/lib/cabinet-profiles.json";
import {buildCabinet,type Profile} from "./cabinet-geometry";
const cabinets:Record<string,Profile>=profiles;
import * as T from "three";
import type { Product, Category } from "@/lib/catalog";

export type Assembly = Partial<Record<Category,Product>>;
export function spec(p:Product|undefined,key:string) {
  return p?.specs.find(s=>s.toLowerCase().startsWith(key.toLowerCase()+":"))?.split(":").slice(1).join(":").trim() || "";
}
const paints:Record<string,string>={white:"#e7e8eb",silver:"#aaaeb4",black:"#24252b",red:"#ba2525",pink:"#ffabc7",blue:"#245299",grey:"#68696d",gray:"#68696d"};
export function caseStyle(p?:Product){
  const text=(spec(p,"caseDesign")+" "+p?.name).toLowerCase();
  const profile=cabinets[p?.id??""];
  const finish=(spec(p,"color")||spec(p,"colour")||p?.name||"").toLowerCase();
  const key=finish.match(/\b(white|silver|black|red|pink|blue|grey|gray)\b/)?.[1];
  const color=profile?(paints[finish]||paints[profile.finish]):/^#[a-f0-9]{6}$/i.test(finish)?finish:key?paints[key]:paints.black;
  const glass=profile?["glass","angled"].includes(profile.front):/glass|panoram|fish.?tank|o11/.test(text);
  const compact=/mini|compact|itx/.test(text);
  return {profile,color,glass,compact,full:/full.tower|evo xl/.test(text),mesh:profile?profile.front==="mesh":!!p&&!glass&&!/solid|silent/.test(text)};
}

export function assemble(parts:Assembly){
  const root=new T.Group();
  const style=caseStyle(parts.Case);
  const panel=style.profile?.finish==="red"?"#24252b":style.color,steel="#474952",dark="#16171d",ink="#090a0c",amber="#ff7425";
  const rotors:T.Group[]=[];
  const materials=new Map<string,T.Material>();
  function mat(color:string){
    if(!materials.has(color))materials.set(color,color.startsWith("!")?
      new T.MeshBasicMaterial({color:color.slice(1)}):
      new T.MeshStandardMaterial({color,metalness:.32,roughness:.44}));
    return materials.get(color)!;
  }
  const cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,40);
  function group(parent:T.Group,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function mesh(parent:T.Group,geo:T.BufferGeometry,x:number,y:number,z:number,color:string){
    const m=new T.Mesh(geo,mat(color));m.position.set(x,y,z);parent.add(m);return m;
  }
  function box(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,color:string){
    const m=mesh(parent,cube,x,y,z,color);m.scale.set(w,h,d);return m;
  }
  function disk(parent:T.Group,x:number,y:number,z:number,r:number,d:number,color:string){
    const m=mesh(parent,disc,x,y,z,color);m.scale.set(r,d,r);m.rotation.x=Math.PI/2;return m;
  }
  function fan(parent:T.Group,x:number,y:number,z:number,r:number,side=false,lit=true){
    const g=group(parent,x,y,z);if(side)g.rotation.y=Math.PI/2;
    disk(g,0,0,0,r,14,ink);
    mesh(g,new T.TorusGeometry(r-4,3,8,64),0,0,9,lit?"!"+amber:steel);
    const blades=group(g,0,0,10);rotors.push(blades);
    for(let i=0;i<9;i++){
      const arm=group(blades);arm.rotation.z=i*Math.PI*2/9;
      const blade=mesh(arm,new T.SphereGeometry(1,10,6),0,r*.52,0,"#383943");
      blade.scale.set(r*.17,r*.35,4);blade.rotation.z=.45;
    }
    disk(g,0,0,14,r*.26,10,steel);disk(g,0,0,20,r*.18,3,dark);return g;
  }
  const mount=new Map<Category,T.Group>();
  function slot(key:Category,x=0,y=0,z=0){
    const g=group(root,x,y,z);g.name=key;mount.set(key,g);return g;
  }
  // X runs rear to front, Y is up, Z faces the glass. Units are millimetres.
  const tower=slot("Case");
  const depth=style.profile?.design?(style.profile.dual?145:112):style.glass?145:style.compact?99:112;
  const shape=style.profile;
  const count=shape?.fans??3;
  const w=style.compact?195:style.full?257:220, h=style.compact?211:style.full?270:240;
  // Scale the assembled preview together to preserve the mounting points.
  if(shape?.dimensions||shape?.photoRatio){
    // Photo ratios affect presentation only, never physical fit checks.
    const [length,width,height]=shape.dimensions??[...shape.photoRatio!,1];
    const scale=Math.min(480/length,300/width,475/height);
    root.scale.set(length*scale/(2*w),height*scale/(2*h),width*scale/(2*depth));
  }
  if(shape?.design){
    buildCabinet(tower,shape,w,h,depth,rotors,!!parts.Fans,Object.keys(parts).some(key=>key!=="Case"&&key!=="OS"),parts.Case?.brand??"");
  }else{
  box(tower,0,0,-depth,w*2,h*2,8,panel);
  box(tower,0,0,-depth+6,w*2-20,h*2-20,5,panel);
  for(const sign of [-1,1]){
    box(tower,0,sign*h,0,w*2,12,depth*2,panel);
    for(const face of [-1,1]){
      box(tower,sign*(w-6),0,face*depth,12,h*2,9,panel);
      box(tower,sign*(w-39),-h-13,face*(depth-28),40,16,30,ink);
    }
  }
  for(let i=-12;i<=12;i++)box(tower,i*13,h+7,0,7,2,depth*1.52,ink);
  box(tower,-w,0,0,6,h*2,depth*2,panel);
  for(let i=0;i<7;i++)box(tower,-w-4,-115+i*17,20,4,11,130,ink);
  const glass=new T.MeshPhysicalMaterial({color:"#b6d3eb",transparent:true,opacity:.085,depthWrite:false,roughness:.15});
  const window=box(tower,0,0,depth,2*w-16,h*2-12,3,panel);window.material=glass;
  // Cable cutouts, board mounts and front I/O.
  for(const y of [-72,30,132])box(tower,70,y,-depth+12,21,63,5,ink);
  for(const x of [-178,-67,39])for(const y of [-82,37,166])disk(tower,x,y,-depth+14,4,6,steel);
  disk(tower,w-24,h+8,-41,8,4,"!"+amber).rotation.x=0;
  if(shape?.front==="angled"){
    for(const sign of [-1,1])box(tower,0,sign*h,0,2*w,14,2*depth,style.color);
    box(tower,w-48,0,depth-48,9,h*2,136,panel).rotation.y=Math.PI/4;
    box(tower,w,0,-48,3,h*2,depth*2-96,panel).material=glass;
  }else if(style.glass){
    box(tower,w,0,0,3,h*2,depth*2,panel).material=glass;
    for(let i=0;i<count;i++)fan(tower,w-65,45+(i-(count-1)/2)*110,-depth+28,51);
    if(!count)for(let i=-5;i<=5;i++)box(tower,w-64+i*9,25,-depth+12,3,h*1.45,3,steel);
  }else if(shape?.front==="wood"){
    box(tower,w,0,0,5,h*2,depth*2,ink);
    for(let i=-8;i<=8;i++)box(tower,w+6,0,i*depth/9,12,h*2,8,i%2?"#966542":"#b87f55");
  }else if(style.mesh){
    for(let i=0;i<count;i++)fan(tower,w-24,(i-(count-1)/2)*134,0,count===2?76:61,true);
    if(!count)box(tower,w-14,0,0,4,h*2,depth*2,ink);
    for(let i=-17;i<=17;i++)box(tower,w,i*h/18,0,2,1.2,depth*2,panel);
    for(let i=-11;i<=11;i++)box(tower,w,0,i*depth/12,2,h*2,1.4,panel);
    for(const side of [-1,1])box(tower,w,0,side*(depth-14),12,h*2,26,panel);
  }else{
    box(tower,w,0,0,9,h*2,depth*2,panel);
    if(shape){
      box(tower,w+5,0,-depth+14,3,h*1.9,7,ink);
      for(let i=0;i<12;i++)box(tower,w+5,90+i*6,depth-24,3,2,26,steel);
    }else box(tower,w+5,0,depth-20,3,h*1.85,4,"!"+amber);
  }
  for(let i=0;i<2;i++)box(tower,w-35,h+7,22*i,17,2,7,ink);
  }
  if(parts.Motherboard){
    const g=slot("Motherboard",-68,45,-depth+18);
    box(g,0,0,0,244,305,5,"#21272b");
    for(let i=0;i<14;i++)box(g,-101+i*15,112,8,9,48,10,steel);
    for(let i=0;i<4;i++)box(g,66+11*i,42,8,6,132,9,ink);
    for(let i=0;i<3;i++)box(g,-38,-130+i*36,7,135,7,10,steel);
    box(g,-97,52,18,42,110,30,steel);
    box(g,-13,42,8,61,61,8,ink);
  }
  if(parts.CPU){
    const g=slot("CPU",-81,87,-depth+35),intel=/LGA/.test(parts.CPU.compatibility?.socket||"");
    box(g,0,0,0,54,intel?62:54,5,intel?"#2279b8":"#316445");
    box(g,0,0,5,45,intel?54:45,7,"#dbdce1");
    box(g,0,0,9,28,6,1,intel?"#217abb":"#b8471e");
  }
  if(parts.RAM){
    const g=slot("RAM",14,87,-depth+49);
    for(const x of [-11,11]){
      box(g,x,0,0,9,134,42,dark);
      box(g,x,0,23,8,128,5,"!#ff9944");
    }
  }
  if(parts.Storage){
    const m2=/NVMe|M\.2/i.test(parts.Storage.name+parts.Storage.compatibility?.interface);
    const g=slot("Storage",m2?-79:101,m2?17:-166,m2?-depth+35:28);
    box(g,0,0,0,m2?92:112,m2?23:38,10,steel);
    for(let i=-1;i<=1;i++)box(g,i*24,0,7,18,14,4,ink);
  }
  if(parts.GPU){
    const length=parts.GPU.compatibility?.gpuLengthMm||265;
    const g=slot("GPU",-w+15+length/2,-53,0);
    const red=/Radeon/i.test(parts.GPU.name);
    box(g,0,0,0,length,54,142,dark);
    box(g,0,28,0,length,3,141,steel);
    for(let i=0;i<9;i++)box(g,length*.31+i*4,30,0,2,1,110,ink);
    box(g,-length/2+2,0,0,5,60,150,steel);
    for(let i=0;i<36;i++)box(g,(i-17.5)*length/38,4,72,3,29,4,steel);
    box(g,0,-17,74,length-12,5,4,red?"!#ff3530":"!#8add52");
    for(const sign of [-1,1])fan(g,sign*length*.24,-29,0,50,false,false).rotation.x=Math.PI/2;
  }
  if(parts.Cooler){
    const g=slot("Cooler",-81,87,-depth+55);
    if(/liquid|AIO/i.test(parts.Cooler.name)){
      disk(g,0,0,17,35,34,dark);disk(g,0,0,36,27,5,"!"+amber);
      box(g,20,h-110,50,225,25,120,steel);
      for(const offset of [-8,8]){
        const curve=new T.CatmullRomCurve3([new T.Vector3(offset,0,20),new T.Vector3(60,50,135+offset),new T.Vector3(90,h-110,50+offset)]);
        mesh(g,new T.TubeGeometry(curve,18,5,8),0,0,0,ink);
      }
    }else{
      for(const z of [37,93])for(let i=-8;i<=8;i++)box(g,0,i*6,z,108,3,39,steel);
      fan(g,0,0,121,55);
    }
  }
  if(parts.PSU){
    const g=slot("PSU",-w+94,-h+54,0);
    box(g,0,0,0,175,86,154,dark);box(g,0,0,78,142,44,4,steel);
    for(let i=-5;i<=5;i++)box(g,i*10,0,81,5,28,4,ink);
    box(g,-101,0,0,14,46,75,ink);
  }
  if(parts.Fans)fan(slot("Fans"),-w+28,138,12,52,true);
  if(shape?.dual){
    for(const [key,node] of mount){
      if(["CPU","Cooler","RAM","Motherboard"].includes(key)||(key==="Storage"&&node.position.z<0))node.position.z+=70;
      if(key==="PSU"){node.position.z=-88;node.scale.z=.58;}
    }
  }
  return {root,rotors,mount};
}

export function disposeObject(root:T.Object3D){
  root.traverse(obj=>{
    if(obj instanceof T.Mesh){
      if(obj instanceof T.InstancedMesh)obj.dispose();
      obj.geometry.dispose();
      for(const material of [obj.material].flat()){
        for(const value of Object.values(material))if(value instanceof T.Texture)value.dispose();
        material.dispose();
      }
    }
  });
}
