import {CustomerBuild} from "@/components/customer-build";
import {starters} from "@/lib/starters";
import {cadFiles} from "@/lib/cabinet-cad";
import { CatalogUnavailable } from "@/components/catalog-unavailable";
import {prisma} from '@/lib/db';
import {supabaseServer} from '@/lib/supabase/server';
import type {Metadata} from 'next';
import {CinematicBuilder} from '@/components/cinematic-builder';
import {getProducts} from '@/lib/products';
export const metadata:Metadata={title:'Custom PC Builder'};
export const dynamic='force-dynamic';
export default async function PCBuilder({searchParams}:{searchParams:Promise<{build?:string;starter?:string}>}){const {build,starter}=await searchParams;const auth=await supabaseServer();const user=build&&auth?(await auth.auth.getUser()).data.user:null;const saved=build&&user?.email?await prisma.pCBuild.findFirst({where:{id:build,user:{email:user.email,disabled:false}},include:{items:true}}):null;const products=await getProducts(true).catch(()=>null);if(!products)return <CatalogUnavailable/>;
 // Only advertise CAD assets installed for this particular catalog listing.
 for(const product of products){
   if(product.category!=="Case"||product.brand.toLowerCase()!=="lian li"||!/^tpcb-cab-[0-9]+$/.test(product.id))continue;
   const file=cadFiles[product.id];
   if(file)product.specs.push("model3d: "+file);
 }
 const preset=!build&&starter?starters(products).find(p=>p.key===starter):undefined;
 return <><div id="configure-pc"/><CinematicBuilder products={products} initialIds={saved?.items.map(i=>i.productId)??preset?.parts.map(p=>p.id)} buildId={saved?.id} initialName={saved?.name}/><CustomerBuild builder/></>;}