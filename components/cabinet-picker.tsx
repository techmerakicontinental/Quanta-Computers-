import Image from 'next/image';
import {useState} from 'react';
import {money,type Product} from '@/lib/catalog';
import {spec} from './pc-mesh';
import './cabinet-picker.css';

function Gallery({item}:{item:Product}){
 const [index,setIndex]=useState(0);
 const photos=item.gallery??[];
 const url=spec(item,'sourceUrl');
 return <section className="cab-gallery">
  {photos.length>0&&<Image unoptimized src={photos[index]} width={250} height={220} alt={item.name}/>}
  <div><strong>{item.name}</strong>
   {item.reference&&<p>Preview only · {money(item.price)} reference price. Save this build or choose an in-stock cabinet to order.</p>}
   {photos.length>1&&<div className="cab-angles">{photos.map((src,i)=><button key={src} aria-label={'Photo '+(i+1)} aria-pressed={i===index} onClick={()=>setIndex(i)}><Image unoptimized src={src} width={48} height={48} alt=""/></button>)}</div>}
   {item.description&&<details><summary>Specifications</summary><p>{item.description}</p></details>}
   {url.startsWith('https://thepcbuilderstore.com/')&&<a href={url} target="_blank" rel="noreferrer">The PC Builder Store ↗</a>}
  </div>
 </section>
}
export function CabinetPicker({items,selected,onSelect}:{items:Product[],selected?:Product,onSelect:(item:Product)=>void}){
 const [query,search]=useState(''),[brand,setBrand]=useState(''),[color,setColor]=useState(''),[page,setPage]=useState(0);
 const colors=(p:Product)=>spec(p,'color').split(' / ').filter(Boolean);
 const filtered=items.filter(p=>(!brand||brand===p.brand)&&(!color||colors(p).includes(color))&&p.name.toLowerCase().includes(query.trim().toLowerCase()));
 const pages=Math.ceil(filtered.length/8);
 return <div className="cab-list">
 {selected&&<Gallery key={selected.id} item={selected}/>}
 <div className="cab-filters">
 <input type="search" aria-label="Search cabinets" placeholder="Search cabinets…" value={query} onChange={e=>{search(e.target.value);setPage(0)}}/>
 <select aria-label="Cabinet brand" value={brand} onChange={e=>{setBrand(e.target.value);setPage(0)}}><option value="">All brands</option>{Array.from(new Set(items.map(p=>p.brand))).sort().map(b=><option key={b}>{b}</option>)}</select>
 <select aria-label="Cabinet color" value={color} onChange={e=>{setColor(e.target.value);setPage(0)}}><option value="">All colors</option>{Array.from(new Set(items.flatMap(colors))).sort().map(c=><option key={c}>{c}</option>)}</select>
 </div>
 <p>{filtered.length} cabinets · Reference prices and photos from The PC Builder Store. 3D shapes and finishes are approximate.</p>
 <div className="cab-grid">{filtered.slice(page*8,page*8+8).map(p=><button key={p.id} disabled={!p.reference&&!p.stock} aria-pressed={selected?.id===p.id} onClick={()=>onSelect(p)}>
 {p.image.startsWith('/')||p.image.startsWith('https://')?<Image unoptimized width={160} height={128} src={p.image} alt=""/>:<span>Sample chassis</span>}
 <strong>{p.name}</strong><small>{p.reference?'REFERENCE':p.sample?'SAMPLE':'STORE'} · {money(p.price)}</small></button>)}</div>
 {pages>1&&<div className="cab-pages"><button disabled={!page} onClick={()=>setPage(page-1)}>← Previous</button>{page+1} / {pages}<button disabled={page+1>=pages} onClick={()=>setPage(page+1)}>Next →</button></div>}
 </div>
}
