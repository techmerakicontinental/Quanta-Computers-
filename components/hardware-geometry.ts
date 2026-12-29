import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {Assembly} from './pc-mesh';
import type {Category,Product} from '@/lib/catalog';

type Mount=(key:Category,x:number,y:number,z:number)=>T.Group;
type Face='front'|'right'|'top'|'bottom';
const graphite='#282a32',ink='#101116',nickel='#a4a9af',carbon='#393d45',gold='#d7ad59',ivory='#e5e6ea';

export function installHardware(parts:Assembly,slot:Mount,rotors:T.Group[],w:number,h:number,depth:number){
 const cube=new T.BoxGeometry(),materials=new Map<string,T.Material>();
 const finish=(p:Product,base=graphite)=>{
   const color=p.specs.find(s=>/^colou?r:/i.test(s))?.split(':')[1].trim()||p.name;
   if(/^#[a-f0-9]{6}$/i.test(color))return color;
   return /\b(white|snow|ice)\b/i.test(color)?ivory:/\bsilver\b/i.test(color)?nickel:/\bblack\b/i.test(color)?ink:base;
 };
 function material(c:string){
   if(!materials.has(c))materials.set(c,c.startsWith('!')?new T.MeshBasicMaterial({color:c.slice(1)}):
     new T.MeshStandardMaterial({color:c,roughness:.42,metalness:c===nickel||c===gold?.58:.23}));
   return materials.get(c)!;
 }
 function mesh(g:T.Group,geo:T.BufferGeometry,x:number,y:number,z:number,c:string){
   const m=new T.Mesh(geo,material(c));m.position.set(x,y,z);g.add(m);return m;
 }
 function box(g:T.Group,x:number,y:number,z:number,a:number,b:number,c:number,col:string,r=0){
   const m=mesh(g,r?new RoundedBoxGeometry(a,b,c,2,r):cube,x,y,z,col);
   if(!r)m.scale.set(a,b,c);
   return m;
 }
 function plate(g:T.Group,x:number,y:number,z:number,r:number,len:number,col:string){
   const m=mesh(g,new T.CylinderGeometry(r,r,len,32),x,y,z,col);
   m.rotation.x=Math.PI/2;
   return m;
 }
 function bank(g:T.Group,n:number,x:number,y:number,z:number,dx:number,dy:number,dz:number,a:number,b:number,c:number,col:string){
   const m=new T.InstancedMesh(cube,material(col),n);
   for(let i=0;i<n;i++)m.setMatrixAt(i,new T.Matrix4().makeScale(a,b,c).setPosition(x+i*dx,y+i*dy,z+i*dz));
   g.add(m);
 }
 function label(g:T.Group,text:string,x:number,y:number,z:number,a:number,b:number,color=ivory,face:Face='front'){
   if(typeof document==='undefined'||!text)return;
   const el=document.createElement('canvas');el.width=512;el.height=Math.max(40,Math.round(512*b/a));
   const ctx=el.getContext('2d');if(!ctx)return;
   ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='800 '+Math.round(el.height*.86)+'px Arial';ctx.fillText(text.toUpperCase(),256,el.height/2,506);
   const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const m=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map,alphaTest:.28}));
   m.position.set(x,y,z);g.add(m);
   if(face==='right')m.rotation.y=Math.PI/2;
   if(face==='top')m.rotation.x=-Math.PI/2;
   if(face==='bottom')m.rotation.x=Math.PI/2;
   return m;
 }
 function rotor(g:T.Group,x:number,y:number,z:number,r:number,brand:string,count:number,face:Face,frame:string){
   const housing=new T.Group();g.add(housing);housing.position.set(x,y,z);
   if(face==='right')housing.rotation.y=Math.PI/2;
   if(face==='bottom')housing.rotation.x=Math.PI/2;
   if(face==='top')housing.rotation.x=-Math.PI/2;
   plate(housing,0,0,0,r,3,ink);
   mesh(housing,new T.TorusGeometry(r-1,1.6,6,56),0,0,2,frame);
   const blades=new T.Group();rotors.push(blades);housing.add(blades);
   const shape=new T.Shape();shape.moveTo(-.1*r,.18*r);
   shape.quadraticCurveTo(.04*r,.55*r,-.32*r,.78*r);
   shape.quadraticCurveTo(-.12*r,.92*r,.15*r,.91*r);
   shape.quadraticCurveTo(.4*r,.52*r,.1*r,.18*r);
   const fan=new T.InstancedMesh(new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:6}),material(carbon),count);
   for(let i=0;i<count;i++)fan.setMatrixAt(i,new T.Matrix4().makeRotationZ(i*Math.PI*2/count).setPosition(0,0,2));
   blades.add(fan);plate(housing,0,0,4,r*.26,5,graphite);label(housing,brand,0,0,6.7,r*.43,r*.12);
 }
 const board=parts.Motherboard;
 if(board){
   const g=slot('Motherboard',-68,45,-depth+18);
   const asus=/asus/i.test(board.brand),armor=finish(board,asus?nickel:carbon);
   const boardH=/matx|micro/i.test(board.compatibility?.formFactor||'')?244:305;
   box(g,0,152-boardH/2,0,244,boardH,4,'#191e23');
   for(const x of [-112,12,111])for(const y of [142,-6,162-boardH]){
     plate(g,x,y,2,4,2,nickel);plate(g,x,y,3.2,2,1,ink);
   }
   bank(g,13,-69,119,6,10,0,0,8,12,7,ink);
   bank(g,10,-64,84,7,0,-10,0,9,8,10,carbon);
   box(g,-98,65,17,43,144,30,armor,3);
   box(g,-10,133,14,134,24,20,armor,2);
   bank(g,16,-72,134,25,8,0,0,2,21,2,graphite);
   for(let i=0;i<6;i++)box(g,-98,24+i*7,33,39,2,2,asus?ivory:nickel).rotation.z=-.39;
   label(g,board.brand,-98,92,33,35,12,asus?ink:ivory);
   box(g,-13,42,7,60,62,9,nickel,2);box(g,-13,42,12,46,50,2,ink);
   for(let i=0;i<4;i++){
     box(g,60+i*11,42,8,7,137,10,i%2?carbon:ink);
     for(const y of [-27,111])box(g,60+i*11,y,13,7,8,9,nickel);
   }
   bank(g,10,111,72,8,0,-5,0,12,4,12,ink);
   for(let i=0;i<(boardH>250?3:2);i++){
     box(g,-43,-53-i*38,8,143,10,11,i?ink:nickel);
     box(g,-43,-53-i*38,14,134,3,1,ink);
   }
   box(g,76,-57,11,65,46,13,armor,3);
   label(g,board.name.split(' ')[0],76,-57,18,48,13,asus?ink:ivory);
   bank(g,6,17,-75,5,0,-6,0,7,4,6,'#55585d');
   plate(g,-83,-73,7,12,5,nickel);
   bank(g,19,-107,150-boardH+8,5,5,0,0,2,4,5,gold);
 }
 if(parts.CPU){
   const p=parts.CPU,g=slot('CPU',-81,87,-depth+35),intel=/intel/i.test(p.brand)||/LGA/.test(p.compatibility?.socket||'');
   box(g,0,0,0,48,intel?55:48,3,'#175440',1);
   box(g,0,0,3,40,intel?48:40,4,'#d1d2ce',2);
   if(!intel)for(const x of [-1,1])for(const y of [-1,1]){
     box(g,x*20,y*11,4,6,6,3,'#164734');
     box(g,x*11,y*20,4,6,6,3,'#164734');
   }
   label(g,intel?'INTEL CORE':'AMD RYZEN',0,4,5.3,32,7,graphite);
   label(g,p.name.replace(/processor/i,'').trim().split(' ').pop()||'',0,-5,5.3,26,5,carbon);
 }
 if(parts.RAM){
   const p=parts.RAM,g=slot('RAM',14,87,-depth+49),paint=finish(p,graphite);
   const rgb=/\brgb\b/i.test(p.name);
   for(const x of [-11,11]){
     box(g,x,0,-17,3,131,15,gold);
     box(g,x,0,0,8,133,36,paint,1.6);
     box(g,x,0,18,7,126,3,rgb?'!#87e2ff':carbon);
     for(const sign of [-1,1])for(let i=0;i<6;i++)box(g,x+4,sign*(32+5*i),0,1,2,26,carbon).rotation.x=.5*sign;
     label(g,p.brand,x+4.5,0,0,27,7,ivory,'right');
     const badge=label(g,p.brand,x,0,20,46,6);if(badge)badge.rotation.z=Math.PI/2;
   }
 }
 if(parts.Storage){
   const p=parts.Storage,m2=/NVMe|M\.2/i.test(p.name+p.compatibility?.interface);
   const g=slot('Storage',m2?-79:101,m2?17:-166,m2?-depth+35:28);
   if(m2){
     box(g,0,0,0,82,22,2,ink);
     box(g,-39,0,1,6,19,1,gold);
     box(g,0,0,2,68,19,2,graphite);
     label(g,p.brand,-12,3,3.2,37,7);
     label(g,'NVMe SSD',-12,-5,3.2,33,5,'#ed6242');
     bank(g,8,11,0,3.2,2.5,0,0,1,14,.2,ivory);
     plate(g,38,0,2,2,2,nickel);
   }else{
     box(g,0,0,0,135,93,24,ink,4);
     box(g,0,0,13,133,91,3,nickel,4);
     plate(g,-12,0,15,41,2,carbon);
     box(g,0,0,17,107,74,1,ivory);
     box(g,0,26,18,107,20,1,'#559e39');
     label(g,p.brand,0,26,19,80,14);
     label(g,p.name.split(' ')[0],-26,2,19,39,16,ink);
     bank(g,25,-40,-20,19,3.2,0,0,1.4,14,1,ink);
     for(const x of [-61,61])for(const y of [-39,39])plate(g,x,y,16,3,2,carbon);
   }
 }
 if(parts.GPU){
   const p=parts.GPU,length=p.compatibility?.gpuLengthMm||265;
   const g=slot('GPU',-w+15+length/2,-53,0);
   const red=/Radeon/i.test(p.name)||p.brand==='AMD',paint=finish(p,red?'#303037':'#1c1e24');
   const half=length/2,rail=red?'#565862':'#454951';
   box(g,0,0,0,length,red?50:43,133,paint,6);
   box(g,-half+2,0,0,4,56,142,nickel);
   bank(g,8,-half-1,4,-47,0,0,13,2,24,6,ink);
   bank(g,Math.floor(length/4)-3,-half+8,1,66,4,0,0,1.4,28,4,rail);
   for(const sign of [-1,1]){
     box(g,0,sign*19,67,length-8,6,6,rail,2);
     box(g,sign*length*.29,0,69,length*.32,31,4,paint,2);
   }
   if(red){
     box(g,0,21,69,length-9,2,2,'!#df2832');
     for(let i=0;i<3;i++)box(g,-half+32+i*8,0,72,4,24,2,'#c52833').rotation.z=-.32;
     label(g,'RADEON',length*.29,0,72,68,16);
     for(const sign of [-1,1])rotor(g,sign*length*.235,-26,0,Math.min(54,length*.21),'AMD',9,'bottom',carbon);
     label(g,p.name.match(/RX\s*\d+\s*XT/i)?.[0]||p.brand,0,26,0,90,16,ivory,'top');
   }else{
     label(g,/geforce/i.test(p.name)?'GeForce RTX':p.brand,-length*.28,0,72,80,15);
     for(const sign of [-1,1]){
       const span=Math.hypot(length-16,116);
       box(g,0,23,0,span,4,10,rail,1).rotation.y=sign*Math.atan2(116,length-16);
     }
     rotor(g,length*.25,25,0,Math.min(54,length*.202),p.brand,9,'top',rail);
     rotor(g,-length*.25,-24,0,Math.min(54,length*.202),p.brand,9,'bottom',rail);
     bank(g,25,length*.05,-22,0,4,0,0,1.4,2,108,carbon);
     for(const sign of [-1,1])box(g,0,-24,0,Math.hypot(length-16,116),4,8,rail,1).rotation.y=sign*Math.atan2(116,length-16);
     label(g,'GEFORCE RTX',length*.27,-27,0,83,15,ivory,'bottom');
     label(g,p.name.match(/RTX\s*\d+\s*(SUPER|Ti)?/i)?.[0]||p.brand,-length*.3,26,0,85,14,ivory,'top');
   }
   box(g,0,9,69,28,12,8,ink);
   bank(g,6,-10,10,73,4,0,0,2,6,1,nickel);
 }
 if(parts.Cooler){
   const p=parts.Cooler,g=slot('Cooler',-81,87,-depth+55),paint=finish(p,graphite);
   if(/liquid|AIO/i.test(p.name)){
     plate(g,0,0,17,35,34,paint);plate(g,0,0,36,27,5,ink);
     label(g,p.brand,0,0,39,47,10);
     box(g,20,h-110,50,225,25,120,carbon);
     for(const offset of [-8,8]){
       const curve=new T.CatmullRomCurve3([new T.Vector3(offset,0,20),new T.Vector3(60,50,135+offset),new T.Vector3(90,h-110,50+offset)]);
       mesh(g,new T.TubeGeometry(curve,18,5,8),0,0,0,ink);
     }
   }else{
     box(g,0,0,-6,52,48,10,nickel);
     for(const x of [-34,21]){
       bank(g,28,x,0,20,0,0,3.6,44,112,1.3,nickel);
       for(const y of [-36,-12,12,36]){
         const bend=new T.CatmullRomCurve3([new T.Vector3(0,y/2,0),new T.Vector3(x,y,16),new T.Vector3(x,y,117)]);
         mesh(g,new T.TubeGeometry(bend,10,3,8),0,0,0,nickel);
       }
       box(g,x,0,122,47,114,6,paint,2);
       for(let i=0;i<5;i++)bank(g,12,x-16+i*8,-45,125,0,8,0,6,6,1,carbon);
       box(g,x,-46,126,29,7,2,'!#16bbae');
     }
     for(const x of [-6,54]){
       box(g,x,0,68,10,117,116,paint,4);
       rotor(g,x+6,0,68,55,p.brand,9,'right',graphite);
     }
     label(g,p.brand,-34,40,126,39,8);
   }
 }
 if(parts.PSU){
   const p=parts.PSU,g=slot('PSU',-w+94,-h+55,0);
   box(g,0,0,0,164,82,150,finish(p,ink),3);
   box(g,0,0,75,148,56,2,graphite);
   box(g,0,-25,77,148,3,1,gold);
   label(g,p.brand,-26,4,77,84,13);
   const watts=p.compatibility?.wattage;
   label(g,watts?watts+'W':'PSU',43,3,77,48,20,gold);
   if(/gold/i.test(p.name))label(g,'80 PLUS GOLD',0,-13,77,65,8,nickel);
   rotor(g,0,41,0,63,p.brand,9,'top',carbon);
   for(let i=1;i<7;i++)mesh(g,new T.TorusGeometry(i*10,1,5,44),0,49,0,graphite).rotation.x=-Math.PI/2;
   for(let i=0;i<3;i++)bank(g,4,83,-22+i*22,-49,0,0,32,5,16,23,carbon);
   box(g,-83,0,0,4,36,60,graphite);
 }
 if(parts.Fans){
   const p=parts.Fans,g=slot('Fans',-w+28,138,12);
   const color=finish(p,ink);
   for(const sign of [-1,1]){
     box(g,0,sign*56,0,20,8,120,color,2);
     box(g,0,0,sign*56,20,120,8,color,2);
   }
   rotor(g,2,0,0,54,p.brand,/arctic/i.test(p.brand)?5:9,'right',color);
 }
}

