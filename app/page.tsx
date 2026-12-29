import {starters} from "@/lib/starters";


import {StoreReviews} from "@/components/store-reviews";
import {InquiryFlow} from "@/components/inquiry-flow";
import {customer} from "@/lib/customer";
import {HeroGallery} from "@/components/hero-gallery";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import {prisma} from '@/lib/db';
export const dynamic='force-dynamic';
import Link from 'next/link';import {ArrowRight,ArrowUpRight} from 'lucide-react';import {ProductCard} from '@/components/storefront';import{getProducts}from'@/lib/products';
export default async function Home(){const account=await customer().catch(()=>null);const products=await getProducts().catch(()=>null);if(!products)return <CatalogUnavailable/>;const now=new Date();const banners=await prisma.banner.findMany({where:{active:true,AND:[{OR:[{startsAt:null},{startsAt:{lte:now}}]},{OR:[{endsAt:null},{endsAt:{gte:now}}]}]},orderBy:{position:"asc"}}).catch(()=>[]);
  const featured=[...new Set([...products.filter(p=>!p.sample),...["GPU","CPU","Motherboard","Cooler"].flatMap(category=>products.filter(p=>p.category===category).slice(0,1)),...products])].slice(0,4);
  const presets=starters(products);
  const categories=[
    ['CPU','Processors','ryzen-7-7800x3d'],['GPU','Graphics cards','geforce-rtx-4070-super'],
    ['Motherboard','Motherboards','z790-wifi-motherboard'],['Cooler','CPU coolers','dual-tower-air-cooler'],
    ['Storage','Storage','1tb-nvme-ssd'],['PSU','Power supplies','850w-gold-psu']
  ];
  return <div className="qhome">
    <HeroGallery builds={presets}/>
    <section className="compareStudio shell" id="studio-specs">
      <h2>{presets.length?'Compare starter builds':'Build from scratch'}</h2>
      {presets.some(p=>p.parts.some(part=>part.sample))&&<p>Sample configurations · Select a build to change its parts.</p>}
      <div>{presets.map(p=><Link href={'/pc-builder?starter='+p.key} key={p.key}>
        <strong>{p.key==='amd'?'AMD':'Intel'} <ArrowUpRight/></strong>
        {p.parts.slice(0,5).map(part=><span key={part.id}><small>{part.category}</small>{part.name.replace(' Processor','')}</span>)}
        <b>₹{p.total.toLocaleString('en-IN')}</b>
      </Link>)}</div>
    </section>
    <section className="shell qblock">
      <div className="qhead"><h2>Components</h2><Link href="/shop">Browse all <ArrowRight size={16}/></Link></div>
      <div className="qparts">{categories.map(([key,title,slug],i)=>
        <Link key={key} href={"/shop?category="+key}><small>0{i+1}</small><img src={"/parts/"+slug+".webp"} alt=""/><span>{title}<ArrowUpRight size={15}/></span></Link>
      )}</div>
    </section>
{banners.map(b=><section className="shell section" key={b.id}><div className="banner"><div><h2>{b.title}</h2><p>{b.subtitle}</p>{b.href&&<Link className="btn" href={b.href}>{b.buttonText||"Explore"}</Link>}</div>{b.imageUrl&&<picture>{b.mobileImageUrl&&<source media="(max-width:600px)" srcSet={b.mobileImageUrl}/>}<img src={b.imageUrl} alt={b.title} style={{maxWidth:"45%",maxHeight:200,objectFit:"contain"}}/></picture>}</div></section>)}
    <section className="shell qblock">
      <div className="qhead"><h2>Featured hardware</h2><Link href="/shop">Shop all <ArrowRight size={16}/></Link></div>
      <div className="grid">{featured.map(p=><ProductCard key={p.id} product={p}/>)}</div>
      {!products.length&&<p>New hardware is coming soon.</p>}
    </section>

    <section className="shell buildStories">
      <div className="qhead"><h2>Inside your build</h2></div>
      <div className="storyGrid">
        <Link href="/shop?category=GPU"><small>01 / GRAPHICS</small><h3>What’s your target resolution?</h3><p>Start with your monitor. For the same game and settings, 1440p asks your GPU to draw 78% more pixels than 1080p.</p><span>Explore graphics cards <ArrowRight size={16}/></span></Link>
        <Link href="/pc-builder"><small>02 / COOLING</small><h3>Make room for airflow.</h3><p>Check cooler height and graphics card length before you settle on a case. Rotate your build to explore the layout.</p><span>Open the 3D builder <ArrowRight size={16}/></span></Link>
      </div>
    </section>
    <InquiryFlow email={account?.email??""} name={account?.name??""} phone={account?.profile?.phone??""}/>
    <section className="shell buildGuide">
      <div><small>BUILD GUIDE</small><h2>Before you order</h2></div>
      <div>{[
        ['Should I start with AMD or Intel?', 'Choose a processor based on the games or apps you use most. Compare the combined cost of the CPU, a motherboard with the right socket and compatible memory.'],
        ['Can I change a starter build?', 'Yes. Select AMD or Intel above, open Customize build and choose another part from any category. Your total updates with each selection.'],
        ['Will my parts fit?', 'The builder checks compatibility where specifications are available. The 3D view is illustrative. Confirm dimensions, power connectors and clearance in the manufacturer specifications before ordering.'],
        ['What does sample mean?', 'Sample prices and stock are for exploring configurations. Confirm the exact parts and availability with the store before buying.']
      ].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    </section>
    <div className="shell notice">Sample listings and 3D illustrations are for reference. Actual finishes may vary.</div>
    <StoreReviews signedIn={!!account} products={account?products.map(({id,name})=>({id,name})):[]}/></div>}
