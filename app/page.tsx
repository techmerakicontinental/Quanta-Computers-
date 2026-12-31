import {BrandStrip} from "@/components/brand-strip";
import logos from "@/lib/brand-logos.json";
import {CustomerBuild} from "@/components/customer-build";
import {BrandDirectory} from "@/components/brand-directory";import {brandCounts} from "@/lib/brand-counts";
import {StoreCampaign} from "@/components/store-campaign";
import "./campaign.css";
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
  const gear=products.filter(p=>["Mouse","Keyboard","Headset","Monitor"].includes(p.category));
  const catalogueBrands=brandCounts(products).sort((a,b)=>b.count-a.count);
  const brands=catalogueBrands.slice(0,6);
  const stripBrands=["AMD","ASUS","Corsair","Intel","MSI","Samsung","Cooler Master","Gigabyte","NVIDIA","Logitech","Kingston","Thermaltake","Razer","Lian Li","DeepCool","HyperX","Sapphire","Zotac"].flatMap(name=>{
    const brand=catalogueBrands.find(b=>b.name===name);
    const logo=logos[name as keyof typeof logos];
    return brand&&logo?[{name,file:String(logo[0]),dark:["AMD","Lian Li","Sapphire"].includes(name)}]:[];
  });
  const presets=starters(products);
  const categories=[
    ['CPU','Processors','ryzen-7-7800x3d'],['GPU','Graphics cards','geforce-rtx-4070-super'],
    ['Motherboard','Motherboards','z790-wifi-motherboard'],['Cooler','CPU coolers','dual-tower-air-cooler'],
    ['RAM','Memory','32gb-ddr5-6000'],['Storage','Storage','1tb-nvme-ssd'],['PSU','Power supplies','850w-gold-psu'],['Case','Cabinets','case']
  ];
  return <div className="qhome">
    <StoreCampaign gear={gear.length>0}/>
    <nav className="quickShop" aria-label="Shop by interest">
      <a href="#components">Components</a><a href="#build-studio">Custom PCs</a><Link href="/custom-pcs">Prebuilt PCs</Link>
      {gear.length>0&&<a href="#gear">Gaming gear</a>}<a href="#customer-build">Customer build</a><a href="#pc-inquiry">Request a quote</a>
    </nav>
    <BrandStrip brands={stripBrands} total={catalogueBrands.length}/>
    <section className="shell qblock" id="components">
      <div className="qhead"><h2>Choose your <span>components.</span></h2><Link href="/shop">Browse all <ArrowRight size={16}/></Link></div>
      <div className="qparts">{categories.filter(([key])=>products.some(p=>p.category===key)).map(([key,title,slug],i)=>
        <Link key={key} href={"/shop?category="+key}><small>0{i+1}</small><img src={slug==="case"?"/quanta-hero-0.webp":"/parts/"+slug+".webp"} alt=""/><span>{title}<ArrowUpRight size={15}/></span></Link>
      )}</div>
    </section>

    <div id="build-studio"><HeroGallery builds={presets}/></div>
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
      <div className="qhead"><h2>Featured hardware</h2><Link href="/shop">Shop all <ArrowRight size={16}/></Link></div>
      <div className="grid">{featured.map(p=><ProductCard key={p.id} product={p}/>)}</div>
      {!products.length&&<p>New hardware is coming soon.</p>}
    </section>

    {brands.length>0&&<section className="shell qblock"><div className="qhead" style={{flexWrap:"wrap"}}><h2>Shop by brand</h2><Link href="/brands">View all brands <ArrowRight size={16}/></Link></div>
      <BrandDirectory brands={brands}/>
    </section>}
    {gear.length>0&&<section className="shell qblock" id="gear">
      <div className="qhead"><h2>Gaming gear</h2></div>
      <div className="gearLinks">{[...new Set(gear.map(p=>p.category))].map(category=><Link href={"/shop?category="+category} key={category}>{category==="Mouse"?"Mice":category+"s"} <ArrowRight size={15}/></Link>)}</div>
      <div className="grid">{gear.slice(0,4).map(p=><ProductCard key={p.id} product={p}/>)}</div>
    </section>}
    {banners.map(b=><section className="shell section" key={b.id}><div className="banner"><div><h2>{b.title}</h2><p>{b.subtitle}</p>{b.href&&<Link className="btn" href={b.href}>{b.buttonText||"Explore"}</Link>}</div>{b.imageUrl&&<picture>{b.mobileImageUrl&&<source media="(max-width:600px)" srcSet={b.mobileImageUrl}/>}<img src={b.imageUrl} alt={b.title} style={{maxWidth:"45%",maxHeight:200,objectFit:"contain"}}/></picture>}</div></section>)}
    <section className="benchStory" id="customer-build">
<div className="benchHeading"><div><small>Customer showcase / 01</small><h2>Inside a <span>Quanta build.</span></h2></div><p>Explore the finished PC in a 27-second film, then switch to the photos for a closer look at the hardware.</p></div>
<CustomerBuild/>
<div className="benchFacts">{[
["06","RGB fans","Three below the graphics card, two at the side and one at the rear."],
["03","Radiator fans","A separate row of fans sits above the motherboard."],
["02","Memory modules","Two illuminated sticks frame the cooling tubes."],
["01","Pump display","The round screen shows CPU and GPU temperatures."]
].map(([n,label,copy])=><div key={label}><small>{label}</small><strong>{n}</strong><p>{copy}</p></div>)}</div></section>
    <section className="shell buildStories">
      <div className="qhead"><h2>Inside your build</h2></div>
      <div className="storyGrid">
        <Link href="/shop?category=GPU"><small>01 / GRAPHICS</small><h3>What’s your target resolution?</h3><p>Start with your monitor. For the same game and settings, 1440p asks your GPU to draw 78% more pixels than 1080p.</p><span>Explore graphics cards <ArrowRight size={16}/></span></Link>
        <Link href="/pc-builder"><small>02 / COOLING</small><h3>Make room for airflow.</h3><p>Check cooler height and graphics card length before you settle on a case. Rotate your build to explore the layout.</p><span>Open the 3D builder <ArrowRight size={16}/></span></Link>
      </div>
    </section>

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
    <div className="buildProof">
<section className="buildSteps"><small>Custom PC planning</small><h2>From wishlist <span>to parts list.</span></h2>
<ol>{[["Start with your workload","Name the games or apps you use most. For gaming, include your monitor’s resolution and refresh rate."],["Set a budget","Decide how much to spend on the tower and whether you need a monitor or accessories too."],["Check the fit","Use the builder to check available compatibility details. Confirm case clearance and power requirements before ordering."]].map(([title,body])=><li key={title}><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol>
<Link href="/pc-builder">Choose your parts <ArrowRight size={17}/></Link></section>
<StoreReviews signedIn={!!account} products={account?products.map(({id,name})=>({id,name})):[]}/></div>
<InquiryFlow email={account?.email??""} name={account?.name??""} phone={account?.profile?.phone??""}/></div>}

