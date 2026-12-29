import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Profile = {
  front:string; finish:string; fans:number; dimensions?:number[];
  design?:string; rear?:boolean; bottom?:number; led?:string;
  photoRatio?:number[]; outline?:boolean; inset?:boolean; roof?:number; display?:boolean; stripe?:string; unlit?:boolean; bend?:number; largeFan?:boolean;
  dual?:boolean; strip?:boolean; twoTone?:boolean; closed?:boolean;
};

// Coordinates use the same component mounting frame as assemble(). The
// enclosing group applies the proportions from the individual catalog record.
export function buildCabinet(tower:T.Group,p:Profile,w:number,h:number,d:number,
  rotors:T.Group[],hasRear:boolean,installed:boolean,brand:string){
  const kind=p.design;
  const white=p.finish==='white', cherry=p.finish==='red';
  const black='#111218', steel='#4c515a', body=white?'#e4e6eb':p.finish==='grey'?'#797f86':'#282b32';
  const inside=p.twoTone?black:body, trim=cherry?'#b41d2b':body;
  const materials=new Map<string,T.Material>();
  function mat(col:string){
    if(!materials.has(col))materials.set(col,col.startsWith('!')?
      new T.MeshBasicMaterial({color:col.slice(1)}):
      new T.MeshStandardMaterial({color:col,roughness:.47,metalness:.28}));
    return materials.get(col)!;
  }
  const glass=new T.MeshPhysicalMaterial({color:'#9cb4c9',opacity:.105,transparent:true,
    depthWrite:false,side:T.DoubleSide,roughness:.18});
  const cube=new T.BoxGeometry();
  function part(parent:T.Object3D,geo:T.BufferGeometry,m:string|T.Material,x:number,y:number,z:number){
    const mesh=new T.Mesh(geo,typeof m==='string'?mat(m):m);
    mesh.position.set(x,y,z); parent.add(mesh);return mesh;
  }
  function box(x:number,y:number,z:number,a:number,b:number,c:number,col:string|T.Material,r=0){
    const m=part(tower,r?new RoundedBoxGeometry(a,b,c,2,r):cube,col,x,y,z);
    if(!r)m.scale.set(a,b,c);
    return m;
  }
  function batch(geo:T.BufferGeometry,col:string,points:T.Matrix4[]){
    const m=new T.InstancedMesh(geo,mat(col),points.length);
    points.forEach((v,i)=>m.setMatrixAt(i,v));tower.add(m);
  }
  const positions=(n:number,step:number)=>Array.from({length:n},(_,i)=>(i-(n-1)/2)*step);
  const vents=(x:number,y:number,z:number,rows:number,length:number,axis:'top'|'rear'|'side')=>{
    const top=axis==='top',side=axis==='side';
    batch(new T.BoxGeometry(top?4:side?length:1,top?1:3,side?1:length),black,
      positions(rows,7).map(i=>new T.Matrix4().makeTranslation(x+(top?i:0),y+(top?0:i),z)));
  };
  const tint:Record<string,number>={ice:.51,rose:.04,gold:.115,green:.34,violet:.75};
  const hue=tint[p.led||''];
  const accent='!#'+new T.Color().setHSL(hue??.54,.96,.61).getHexString();
  function rgb(geo:T.BufferGeometry,r:number,phase:number){
    const pos=geo.getAttribute('position'),colors=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),t=Math.hypot(x,y)/r;
      const c=new T.Color().setHSL(hue??(Math.atan2(y,x)/(2*Math.PI)+phase+1)%1,.88,.46+.3*Math.min(1,t));
      colors.push(c.r,c.g,c.b);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return new T.MeshBasicMaterial({vertexColors:true});
  }
  function fan(x:number,y:number,z:number,r:number,axis:'front'|'side'|'floor'|'rear',phase=.46){
    const frame=new T.Group();frame.position.set(x,y,z);tower.add(frame);
    if(axis==='front')frame.rotation.y=Math.PI/2;
    if(axis==='rear')frame.rotation.y=Math.PI/2;
    if(axis==='floor')frame.rotation.x=-Math.PI/2;
    part(frame,new RoundedBoxGeometry(2*r,2*r,18,1,6),inside,0,0,-9);
    part(frame,new T.CircleGeometry(r-1,48),black,0,0,1);
    const ring=new T.TorusGeometry(r-4,2.8,6,56);
    part(frame,ring,p.unlit?steel:rgb(ring,r,phase),0,0,4);
    const wheel=new T.Group();frame.add(wheel);rotors.push(wheel);
    const blade=new T.Shape();
    blade.moveTo(0,.15*r);blade.quadraticCurveTo(.33*r,.38*r,.26*r,.81*r);
    blade.quadraticCurveTo(.09*r,.9*r,-.24*r,.78*r);
    blade.quadraticCurveTo(.06*r,.53*r,-.12*r,.15*r);
    const bladeGeo=new T.ShapeGeometry(blade,6);
    const blades=new T.InstancedMesh(bladeGeo,new T.MeshStandardMaterial({
      color:white?'#ccd9eb':'#69738d',metalness:.26,side:T.DoubleSide,
      emissive:new T.Color(accent.slice(1)),emissiveIntensity:p.unlit?0:.18}),9);
    for(let i=0;i<9;i++)blades.setMatrixAt(i,new T.Matrix4().makeRotationZ(i*Math.PI*2/9).setPosition(0,0,3));
    wheel.add(blades);
    if(!p.unlit){
      const halo=new T.RingGeometry(r*.25,r*.94,56,5);
      const glow=rgb(halo,r,phase);
      glow.opacity=.52;glow.transparent=true;glow.depthWrite=false;glow.blending=T.AdditiveBlending;
      part(frame,halo,glow,0,0,5);
    }
    part(frame,new T.CircleGeometry(r*.29,28),steel,0,0,6);
    part(frame,new T.CircleGeometry(r*.23,28),inside,0,0,7);
    part(frame,new T.TorusGeometry(r*.22,1,5,24),p.unlit?steel:accent,0,0,8);
    return frame;
  }
  const tower300=kind==='tower', touch=kind==='touch', bevel=kind==='bevel';
  const cut=touch?91:tower300?68:bevel?64:0;
  const radius=kind==='curve'?p.bend??49:0;
  const recess=cut||radius;
  const lip=touch?31:tower300?52:p.dual?14:19;
  const top=tower300?42:touch?18:11;
  const floor=-h+lip,ceiling=h-top,height=ceiling-floor,center=(ceiling+floor)/2;
  // Extrude the footprint, including chamfered or curved panoramic corners.
  function cap(y:number,thickness:number){
    const path=new T.Shape();
    path.moveTo(-w,-d);path.lineTo(w-recess,-d);
    if(radius)path.absarc(w-radius,-d+radius,radius,-Math.PI/2,0,false);
    else path.lineTo(w,-d+cut);
    path.lineTo(w,d-(tower300?cut:0));
    if(tower300)path.lineTo(w-cut,d);
    path.lineTo(-w,d);path.closePath();
    const slab=part(tower,new T.ExtrudeGeometry(path,{depth:thickness,bevelEnabled:false}),trim,0,y,0);
    slab.rotation.x=-Math.PI/2;
  }
  cap(-h,lip);cap(ceiling,top);
  box(tower300?-cut/2:0,center,-d,2*w-(tower300?cut:0),height,5,inside);
  box(-w,center,0,5,height,d*2,inside);
  box(-w+7,center,d-3,15,height,7,body);
  for(const sign of [-1,1])for(const end of [-1,1])box(sign*(w-48),-h-8,end*(d-37),58,16,30,black,4);
  vents(-16,h+.2,0,39,1.5*d,'top');
  vents(-w-3,ceiling-78,21,16,106,'rear');
  vents(-w-3,-53,12,17,135,'rear');
  vents(0,28,-d-3,24,w*1.45,'side');
  box(-w-3,ceiling-101,-d+40,2,152,49,black);
  box(-w-3,floor+56,0,2,84,147,black);
  for(const y of positions(7,17))box(-w-5,y-54,25,5,8,118,steel);
  for(const y of [-78,25,126])box(69,y,-d+4,22,55,4,black,2);
  for(const z of [-16,9,34])box(w-32,h+1,z,15,2,7,black);
  const button=part(tower,new T.CylinderGeometry(8,8,2,24),accent,w-32,h+1,-48);
  button.name='Power';
  const closed=p.closed&&!installed;
  box(-recess/2,center,d,2*w-recess,height,2,closed?body:glass);
  if(closed)vents(-75,54,d+1.2,21,110,'side');
  if(radius){
    const pane=new T.CylinderGeometry(radius,radius,height,36,1,true,0,Math.PI/2);
    part(tower,pane,glass,w-radius,center,d-radius);
  }
  if(cut){
    const diagonal=Math.SQRT2*cut;
    const corner=(x:number,z:number,width:number,y:number,len:number,color:string|T.Material)=>
      box(x,y,z,3,len,width,color).rotateY(-Math.PI/4);
    corner(w-cut/2,d-cut/2,diagonal,center,height,touch?black:glass);
    if(touch){
      for(let i=0;i<28;i++){
        const k=i/27;
        const rgb=new T.Color().setHSL((cherry?.98:.61)+k*.13,.86,.16+.21*k);
        corner(w-cut/2+2,d-cut/2+2,diagonal-13,floor+16+k*(height-32),(height-32)/27+1,'!#'+rgb.getHexString());
      }
      for(let i=0;i<8;i++)corner(w-cut/2+4,d-cut/2+4,68+29*Math.sin(i),center+72-i*17,4,i%3?accent:'!#ffffff');
    }
    if(tower300)box(w-cut/2,center,-d+cut/2,3,height,diagonal,glass).rotation.y=Math.PI/4;
  }
  const panoramic=['pano','curve','frame','touch','tower','bevel'].includes(kind||'');
  if(panoramic){
    const frontWidth=2*d-recess-(tower300?cut:0);
    box(w,center,tower300?0:-recess/2,2,height,frontWidth,glass);
    if(kind==='frame'||tower300){
      for(const z of [d-recess,-d+(tower300?cut:0)])box(w,center,z,9,height,8,trim);
      for(const k of [-1,1])box(-recess/2,center+k*(height/2-6),d,2*w-recess,10,6,trim);
    }
    if(p.fans){
      const r=p.fans===3?52:57;
      for(const y of positions(p.fans,r*2+4))fan(w-66,center+y+(p.dual?0:39),-d+31,r,'side');
    }else if(!tower300)vents(w-70,center,-d+4,42,91,'side');
    if(p.strip){
      for(const y of [floor+4,ceiling-4]){
        box(-recess/2,y,d,2*w-recess,3,3,accent);
        box(w,y,-recess/2,3,3,2*d-recess,accent);
      }
    }
  }else{
    box(w-39,center,0,4,height,d*2,inside);
    if(p.fans){
      const r=p.fans===2?Math.min(d-12,p.largeFan?85:72):Math.min(65,height/6-4);
      for(const y of positions(p.fans,r*2+7))fan(w-12,center+y,0,r,'front');
    }
    for(const sign of [-1,1])box(w-15,center,sign*(d-5),34,height,10,body);
    if(['plain','slit','lcd'].includes(kind||'')){
      box(w,center,0,8,height,2*d,body,4);
      box(w+4,center,d-18,2,height-14,4,black);
      if(kind==='slit')for(let i=0;i<9;i++)box(w+5,center,-d+12+i*5,2,height-25,2,black);
      if(kind==='lcd'){
        const display=part(tower,new T.CircleGeometry(39,48),black,w+5,floor+58,-30);
        display.rotation.y=Math.PI/2;
        part(tower,new T.TorusGeometry(30,2,6,48,4.5),accent,w+6,floor+58,-30).rotation.y=Math.PI/2;
      }
      if(kind==='plain')box(w+5,ceiling-36,-d+28,3,16,6,steel);
    }else if(kind==='wood'){
      for(const z of positions(15,d/8))box(w,center,z,9,height-6,d/11,'#916449',2);
    }else{
      const hex=kind==='hex',facet=kind==='facet'||kind==='wing';
      const frames=hex?new T.RingGeometry(8,9,6):new T.PlaneGeometry(4,4);
      const matrices:T.Matrix4[]=[];
      const step=hex?15:7;
      for(let j=0;j<(height-9)/step;j++){
        const y=floor+5+step*j;
        for(let z=-d+12+(j%2)*step/2;z<d-10;z+=step){
          matrices.push(new T.Matrix4().makeRotationY(Math.PI/2).setPosition(w+2,y,z));
        }
      }
      batch(frames,white?'#c5c8c9':'#1a1c21',matrices);
      if(facet)for(const sign of [-1,1]){
        const bar=box(w+3,center,sign*d*.73,8,height*.99,kind==='wing'?51:29,body,3);
        bar.rotation.x=sign*.12;
        box(w+7,center,sign*d*.56,3,height*.98,3,accent).rotation.x=sign*.12;
      }
    }
  }
  if(p.outline){
    for(const side of [-1,1]){
      box(w+2,center,side*(d-9),4,height-12,3,accent);
      box(-w+9,center,d+2,3,height-12,3,accent);
    }
  }
  if(p.inset){
    for(const sign of [-1,1]){
      box(w+6,center,sign*(d-10),14,height,15,trim,3);
      box(w+6,center+sign*(height/2-7),0,14,14,2*d,trim,3);
    }
  }
  if(p.stripe){
    const stripe=box(w+9,center,0,4,height*1.02,7,trim);
    if(p.stripe==='slash')stripe.rotation.x=.34;
    else stripe.position.z=d-16;
  }
  if(p.display){
    box(w-68,floor+44,d,94,42,5,black,2);
    for(let i=0;i<9;i++)box(w-98+i*7,floor+42,d+3,4,8+12*Math.abs(Math.cos(i)),1,accent);
  }
  if(brand&&typeof document!=="undefined"){
    const canvas=document.createElement("canvas");
    canvas.width=512;canvas.height=80;
    const ctx=canvas.getContext("2d");
    if(ctx){
      ctx.fillStyle=white&&!p.twoTone?"#252732":"#d8dbe5";
      ctx.font="bold 50px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(brand.toUpperCase(),256,40,485);
      const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
      const badge=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
      part(tower,new T.PlaneGeometry(88,13),badge,-w+70,-h+lip/2,d+1);
    }
  }
  if(p.roof)for(const x of positions(p.roof,111))fan(x,ceiling-22,30,52,'floor').rotation.x=Math.PI/2;
  if(p.rear&&!hasRear)fan(-w+25,ceiling-70,12,52,'rear');
  if(p.bottom)for(const x of positions(p.bottom,109))fan(x,floor+(p.dual?23:112),30,50,'floor');
  if(!p.dual&&!tower300){
    const level=floor+89;
    box(-13,level,0,2*w-60,4,2*d-7,inside);
    box(-13,level-10,d-6,2*w-60,19,7,inside);
    if(!installed){
      box(-66,floor+35,d-6,2*w-172,70,7,inside);
      vents(-65,floor+36,d-2,6,w*.91,'side');
    }
    box(w-64,floor+39,d-5,108,78,6,inside);
    vents(w-64,floor+40,d-1,8,79,'side');
  }
}

