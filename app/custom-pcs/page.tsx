import {CustomerBuild} from "@/components/customer-build";


import {HeroGallery} from "@/components/hero-gallery";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import type{Metadata}from'next';import{getProducts}from'@/lib/products';import{ProductCard}from'@/components/storefront';export const metadata:Metadata={title:'Custom Gaming PCs'};export default async function CustomPCs(){const catalog=await getProducts().catch(()=>null);if(!catalog)return <CatalogUnavailable/>;const products=catalog.filter(p=>p.category==='Prebuilt');return <div className="qhome"><HeroGallery builds={[]} systems={products}/><section className="shell qblock" id="studio-specs"><div className="qhead"><h2>Prebuilt PCs</h2></div>{products.length?<div className="grid">{products.map(p=><ProductCard product={p} key={p.id}/>)}</div>:<div className="empty">No custom PCs are published yet.</div>}</section><CustomerBuild/></div>}
