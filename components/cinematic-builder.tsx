'use client';

import {useState} from 'react';
import {saveBuild} from '@/app/account/saved-builds/actions';
import Link from 'next/link';
import {ArrowLeft, ArrowRight, Cpu, CircuitBoard, MemoryStick, HardDrive, Fan, Monitor, Zap, Box, Check, ShoppingBag, RotateCcw, ShieldCheck} from 'lucide-react';
import {compatibility, money, type Product} from '@/lib/catalog';
import {useCart} from '@/store/cart';
import './builder.css';

const slots = [
  {id:'CPU', label:'Processor',icon:Cpu}, {id:'Motherboard',label:'Motherboard',icon:CircuitBoard},
  {id:'GPU',label:'Graphics card',icon:Monitor}, {id:'RAM',label:'Memory',icon:MemoryStick},
  {id:'Storage',label:'Storage',icon:HardDrive}, {id:'PSU',label:'Power supply',icon:Zap},
  {id:'Case',label:'Cabinet',icon:Box}, {id:'Cooler',label:'Cooling',icon:Fan},
  {id:'Fans',label:'Case fans',icon:Fan}, {id:'OS',label:'Operating system',icon:Monitor},
] as const;
type Slot = typeof slots[number]['id'];
const required:Slot[]=['CPU','Motherboard','GPU','RAM','Storage','PSU','Case','Cooler'];

export function CinematicBuilder({products,initialIds=[],buildId,initialName="My Quanta build"}:{products:Product[];initialIds?:string[];buildId?:string;initialName?:string}) {
  const [active,setActive]=useState<Slot>('CPU');
  const [chosen,setChosen]=useState<Partial<Record<Slot,Product>>>(Object.fromEntries(products.filter(p=>initialIds.includes(p.id)).map(p=>[p.category,p])));
  const [buildName,setBuildName]=useState(initialName);
  const [savedId,setSavedId]=useState(buildId);
  const [saving,setSaving]=useState(false);
  const [view,setView]=useState(false);
  const [notice,setNotice]=useState('');
  const add=useCart(s=>s.add);
  const selected=Object.values(chosen);
  const report=compatibility(selected);
  const total=selected.reduce((sum,p)=>sum+p.price,0);
  const slot=slots.find(s=>s.id===active)!;
  const [platform,setPlatform]=useState('');
  const options=products.filter(p=>p.category===active && (active!=='CPU'||!platform||p.brand.toUpperCase()===platform));
  const missing=required.filter(s=>!chosen[s]);
  const blocked=missing.length>0 || report.checks.some(c=>c.state==='warn') || selected.some(p=>p.stock<1);
  function select(p:Product){setChosen(c=>({...c,[active]:p}));setNotice(`${p.name} selected`);}
  return <section className="configurator" aria-label="Custom PC configurator">
    <header className="rig-header"><Link href="/shop" className="rig-back" aria-label="Back to shop"><ArrowLeft size={16}/></Link><div><span className="rig-kicker">QUANTA COMPUTURES / CUSTOM SERIES</span><h1>QUANTA <strong>ONE</strong><span> / YOUR BUILD</span></h1></div><div className="rig-checkout"><div><small>CONFIGURATION TOTAL</small><strong>{money(total)}</strong></div><button disabled={blocked} onClick={()=>{selected.forEach(add);setNotice('Your components have been added to the cart.');}}><ShoppingBag size={14}/> Add build to cart</button></div></header>
    <div className="rig-workspace">
      <nav className="rig-navigation" aria-label="Component categories">{slots.map(({id,label,icon:Icon},i)=><button key={id} aria-pressed={active===id} className={active===id?'active':''} onClick={()=>setActive(id)}><span className="rig-nav-icon">{chosen[id]?<Check size={15}/>:<Icon size={15}/>}</span><span>{label}</span><small>{String(i+1).padStart(2,'0')}</small></button>)}</nav>
      <div className="rig-stage"><div className="rig-stage-label"><span className="rig-live-dot"/> DESIGNED BY YOU. BUILT FOR MORE.</div><div className="rig-scene"><div className="rig-beam beam-one"/><div className="rig-beam beam-two"/><div className="rig-floor"/><div className={`rig-tower ${view?'alternate':''}`} role="img" aria-label="Illustrative black gaming PC with illuminated fans"><div className="rig-tower-top"/><div className="rig-tower-side"><div className="rig-board"><div className="rig-chip">Q</div><i/><i/></div><div className="rig-fan rear-fan"/><div className="rig-gpu">QUANTA <span>GRAPHICS</span></div><div className="rig-psu">QUANTA COMPUTURES</div></div><div className="rig-tower-front"><b>Q</b><div className="rig-fan"/><div className="rig-fan"/><div className="rig-fan"/><span/></div></div><div className="rig-platform"/></div><div className="rig-view-controls"><button onClick={()=>setView(v=>!v)}><RotateCcw size={14}/> Change perspective</button><span>Illustrative chassis · components may differ</span></div><div className="rig-stage-caption"><span>BUILT BY QUANTA</span><h2>Build your <em>dream PC.</em></h2><p>Every component. Every possibility. Make it yours.</p></div></div>
      <aside className="rig-inspector"><span className="rig-kicker">BUILD INTELLIGENCE</span><h2>Your configuration</h2><div className="rig-progress"><span style={{width:`${required.filter(s=>chosen[s]).length/required.length*100}%`}}/></div><p className="rig-muted">{required.filter(s=>chosen[s]).length} / {required.length} essential components selected</p><div className="rig-power"><Zap size={19}/><div><strong>{chosen.CPU&&chosen.GPU&&report.watts!==null?`${report.watts} W`:'— W'}</strong><small>CPU + GPU estimated draw</small></div></div><p className="rig-muted">{chosen.CPU&&chosen.GPU&&report.recommended?`Baseline PSU recommendation: ${report.recommended} W+. Allow for other components and peak loads.`:'Select a processor and graphics card for a power estimate.'}</p><div className="rig-selected">{slots.map(s=><div key={s.id}><span>{s.label}</span><button onClick={()=>setActive(s.id)}>{chosen[s.id]?.name??'Select component'}<ArrowRight size={11}/></button></div>)}</div><details className="rig-compatibility"><summary><ShieldCheck size={15}/> Compatibility ({report.checks.length})</summary>{report.checks.length?report.checks.map(c=><p key={c.name} data-state={c.state}><b>{c.name}</b><br/>{c.detail}</p>):<p>Select components to run compatibility checks.</p>}</details><label className="rig-muted">Build name<input value={buildName} onChange={e=>setBuildName(e.target.value)} maxLength={100} style={{width:"100%",padding:8,marginTop:8}}/></label><button disabled={saving||!selected.length} style={{marginTop:10,padding:8}} onClick={async()=>{setSaving(true);try{const r=await saveBuild({id:savedId,name:buildName,ids:selected.map(p=>p.id)});setNotice(r.error??r.success??"Saved");if(r.id)setSavedId(r.id);}catch{setNotice("Unable to save build.");}finally{setSaving(false);}}}>{saving?"Saving…":"Save configuration"}</button><Link className="rig-cart-link" href="/cart">View shopping cart <ArrowRight size={13}/></Link></aside>
    </div>
    <div className="rig-picker"><div className="rig-picker-intro"><span className="rig-kicker">{String(slots.findIndex(s=>s.id===active)+1).padStart(2,'0')} / CONFIGURE YOUR SYSTEM</span><h2>{slot.label}</h2><p>{chosen[active]?.specs.join(' · ')||`Find the ${slot.label.toLowerCase()} for your next build. Select a component to compare its specifications and update your total.`}</p>{chosen[active]&&<button onClick={()=>{setChosen(c=>{const next={...c};delete next[active];return next;});setNotice('Component removed.');}}>Remove selection</button>}</div>{active==='CPU'&&<div className="platforms">{['AMD','INTEL'].map(brand=><button key={brand} aria-pressed={platform===brand} onClick={()=>setPlatform(platform===brand?'':brand)}>{brand}</button>)}</div>}<div className="rig-options" role="group" aria-label={`${slot.label} options`}>{options.length?options.map(p=><button key={p.id} disabled={p.stock<1} aria-pressed={chosen[active]?.id===p.id} className={`rig-option ${chosen[active]?.id===p.id?'selected':''}`} onClick={()=>select(p)}><span className="rig-option-top"><slot.icon size={25}/>{chosen[active]?.id===p.id?<Check size={15}/>:<span>{p.sample?'SAMPLE':p.stock>0?'AVAILABLE':'UNAVAILABLE'}</span>}</span><small>{p.brand}</small><strong>{p.name}</strong><p>{p.specs.slice(0,2).join(' · ')}</p><b>{money(p.price)}</b></button>):<p className="rig-muted">No components available in this category yet.</p>}</div></div>
    <footer className="rig-bottom"><span role="status" aria-live="polite">{notice||'Select a component to begin your build.'}</span><span>{missing.length?`Still needed: ${missing.join(', ')}`:report.checks.some(c=>c.state==='warn')?'Resolve compatibility warnings before adding to cart.':'Review compatibility details before checkout.'}</span></footer>
  </section>;
}
