import Image from 'next/image';
import {useState} from 'react';
import {money,type Product} from '@/lib/catalog';
import profiles from "@/lib/cabinet-profiles.json";
import {spec} from './pc-mesh';
import './cabinet-picker.css';

export function CabinetPhotos({item,onRotate}:{item:Product,onRotate:()=>void}){
 const [index,setIndex]=useState(0);
 const photos=item.gallery??[];
 return <section className="qc-viewer cabinet-photos" aria-label="Selected cabinet">
  <div className="qc-title"><small>YOUR CABINET</small></div>
  <div className="cab-photo">
   <Image unoptimized fill src={photos[index]} alt={item.name+' · '+(index+1)}/>
   {photos.length>1&&<>
    <button aria-label="Previous photo" onClick={()=>setIndex((index+photos.length-1)%photos.length)}>‹</button>
    <button aria-label="Next photo" onClick={()=>setIndex((index+1)%photos.length)}>›</button>
   </>}
  </div>
  <div className="cab-caption">
   <strong aria-live="polite">{item.name}</strong>
   {photos.length>1&&<span>{index+1} / {photos.length}</span>}
   <button onClick={onRotate}>View 360° build</button>
  </div>
 </section>
}
export function CabinetPicker({items,selected,onSelect}:{items:Product[],selected?:Product,onSelect:(item:Product)=>void}){
 const [query,search]=useState(''),[brand,setBrand]=useState(''),[color,setColor]=useState(''),[page,setPage]=useState(0);
 const [cadOnly,setCadOnly]=useState(false);
 const hasCAD=(p:Product)=>/^lian-li-[0-9]+\.glb$/.test(spec(p,'model3d'));
 const colors=(p:Product)=>{
   const profile=profiles[p.id as keyof typeof profiles];
   const declared=spec(p,"color").split(" / ").filter(Boolean);
   return profile&&"design" in profile?[profile.finish]:declared;
 };
 const filtered=items.filter(p=>(!cadOnly||hasCAD(p))&&(!brand||brand===p.brand)&&(!color||colors(p).includes(color))&&p.name.toLowerCase().includes(query.trim().toLowerCase()));
 const pages=Math.ceil(filtered.length/8);
 return <div className="cab-list">
 {selected&&<div className="cab-gallery"><div><strong>{selected.name}</strong>{selected.reference&&<p>Preview only · Save your build or choose an in-stock cabinet to order.</p>}<details key={selected.id}><summary>Specifications</summary><p>{selected.description}</p></details></div></div>}
 <div className="cab-filters">
 <input type="search" aria-label="Search cabinets" placeholder="Search cabinets…" value={query} onChange={e=>{search(e.target.value);setPage(0)}}/>
 <select aria-label="Cabinet brand" value={brand} onChange={e=>{setBrand(e.target.value);setPage(0)}}><option value="">All brands</option>{Array.from(new Set(items.map(p=>p.brand))).sort().map(b=><option key={b}>{b}</option>)}</select>
 <select aria-label="Cabinet color" value={color} onChange={e=>{setColor(e.target.value);setPage(0)}}><option value="">All colors</option>{Array.from(new Set(items.flatMap(colors))).sort().map(c=><option key={c}>{c}</option>)}</select>
 </div>
 <button className="cad-filter" aria-pressed={cadOnly} onClick={()=>{setCadOnly(!cadOnly);setPage(0)}}>Manufacturer CAD only ({items.filter(hasCAD).length})</button>
 <p>{filtered.length} cabinets · Reference prices are estimates. 3D shapes and finishes are approximate.</p>
 <div className="cab-grid">{filtered.slice(page*8,page*8+8).map(p=><button key={p.id} disabled={!p.reference&&!p.stock} aria-pressed={selected?.id===p.id} onClick={()=>onSelect(p)}>
 {p.image.startsWith('/')||p.image.startsWith('https://')?<Image unoptimized width={160} height={128} src={p.image} alt=""/>:<span>Sample chassis</span>}
 <strong>{p.name}</strong>{hasCAD(p)&&<small>{p.id==="tpcb-cab-29691"?"LIAN LI CAD · RECREATED TRIM":"LIAN LI CAD"}</small>}<small>{p.reference?'REFERENCE':p.sample?'SAMPLE':'STORE'} · {money(p.price)}</small></button>)}</div>
 {pages>1&&<div className="cab-pages"><button disabled={!page} onClick={()=>setPage(page-1)}>← Previous</button>{page+1} / {pages}<button disabled={page+1>=pages} onClick={()=>setPage(page+1)}>Next →</button></div>}
 </div>
}
