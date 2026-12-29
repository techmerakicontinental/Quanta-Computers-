import "./home.css";
import {StoreReviews} from "@/components/store-reviews";
import {InquiryFlow} from "@/components/inquiry-flow";
import {customer} from "@/lib/customer";
import {HeroGallery} from "@/components/hero-gallery";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import {prisma} from '@/lib/db';
export const dynamic='force-dynamic';
import Link from 'next/link';import {ArrowRight,ArrowUpRight} from 'lucide-react';import {ProductCard} from '@/components/storefront';import{getProducts}from'@/lib/products';
export default async function Home(){const account=await customer().catch(()=>null);const products=await getProducts().catch(()=>null);if(!products)return <CatalogUnavailable/>;const now=new Date();const banners=await prisma.banner.findMany({where:{active:true,AND:[{OR:[{startsAt:null},{startsAt:{lte:now}}]},{OR:[{endsAt:null},{endsAt:{gte:now}}]}]},orderBy:{position:"asc"}}).catch(()=>[]);
  const categories=[
    ['CPU','Processors','ryzen-7-7800x3d'],['GPU','Graphics cards','geforce-rtx-4070-super'],
    ['Motherboard','Motherboards','z790-wifi-motherboard'],['Cooler','CPU coolers','dual-tower-air-cooler'],
    ['Storage','Storage','1tb-nvme-ssd'],['PSU','Power supplies','850w-gold-psu']
  ];
  return <div className="qhome">
    <HeroGallery/>
    <section className="shell qblock">
      <div className="qhead"><h2>Shop by category</h2><Link href="/shop">All categories <ArrowRight size={16}/></Link></div>
      <div className="qparts">{categories.map(([key,title,slug])=>
        <Link key={key} href={"/shop?category="+key}><img src={"/parts/"+slug+".webp"} alt=""/><span>{title}<ArrowUpRight size={15}/></span></Link>
      )}</div>
    </section>
{banners.map(b=><section className="shell section" key={b.id}><div className="banner"><div><h2>{b.title}</h2><p>{b.subtitle}</p>{b.href&&<Link className="btn" href={b.href}>{b.buttonText||"Explore"}</Link>}</div>{b.imageUrl&&<picture>{b.mobileImageUrl&&<source media="(max-width:600px)" srcSet={b.mobileImageUrl}/>}<img src={b.imageUrl} alt={b.title} style={{maxWidth:"45%",maxHeight:200,objectFit:"contain"}}/></picture>}</div></section>)}
    <section className="shell qblock">
      <div className="qhead"><h2>Explore the store</h2><Link href="/shop">Shop all <ArrowRight size={16}/></Link></div>
      <div className="grid">{products.slice(0,4).map(p=><ProductCard key={p.id} product={p}/>)}</div>
      {!products.length&&<p>New hardware is coming soon.</p>}
    </section>
    <div className="shell qpaths">
      <Link href="/pc-builder"><small>01 / CUSTOM PC</small><strong>Build in 3D</strong><span>Choose your parts <ArrowRight/></span></Link>
      <Link href="/custom-pcs"><small>02 / PREBUILT PCs</small><strong>Start with a full setup</strong><span>Explore systems <ArrowRight/></span></Link>
    </div>
    <InquiryFlow email={account?.email??""} name={account?.name??""} phone={account?.profile?.phone??""}/>
    <div className="shell notice">Sample listings and 3D illustrations are for reference. Actual finishes may vary.</div>
    <StoreReviews signedIn={!!account} products={account?products.map(({id,name})=>({id,name})):[]}/></div>}
