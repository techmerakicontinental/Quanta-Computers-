import {starters} from "@/lib/starters";
import "./home.css";
import "./studio.css";
import {StoreReviews} from "@/components/store-reviews";
import {InquiryFlow} from "@/components/inquiry-flow";
import {customer} from "@/lib/customer";
import {HeroGallery} from "@/components/hero-gallery";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import {prisma} from '@/lib/db';
export const dynamic='force-dynamic';
import Link from 'next/link';import {ArrowRight,ArrowUpRight} from 'lucide-react';import {ProductCard} from '@/components/storefront';import{getProducts}from'@/lib/products';
export default async function Home(){const account=await customer().catch(()=>null);const products=await getProducts().catch(()=>null);if(!products)return <CatalogUnavailable/>;const now=new Date();const banners=await prisma.banner.findMany({where:{active:true,AND:[{OR:[{startsAt:null},{startsAt:{lte:now}}]},{OR:[{endsAt:null},{endsAt:{gte:now}}]}]},orderBy:{position:"asc"}}).catch(()=>[]);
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
      <div className="grid">{products.slice(0,4).map(p=><ProductCard key={p.id} product={p}/>)}</div>
      {!products.length&&<p>New hardware is coming soon.</p>}
    </section>

    <InquiryFlow email={account?.email??""} name={account?.name??""} phone={account?.profile?.phone??""}/>
    <div className="shell notice">Sample listings and 3D illustrations are for reference. Actual finishes may vary.</div>
    <StoreReviews signedIn={!!account} products={account?products.map(({id,name})=>({id,name})):[]}/></div>}
