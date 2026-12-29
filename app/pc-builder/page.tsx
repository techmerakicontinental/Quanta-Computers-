import { CatalogUnavailable } from "@/components/catalog-unavailable";
import {prisma} from '@/lib/db';
import {supabaseServer} from '@/lib/supabase/server';
import type {Metadata} from 'next';
import {CinematicBuilder} from '@/components/cinematic-builder';
import {getProducts} from '@/lib/products';
export const metadata:Metadata={title:'Custom PC Builder'};
export const dynamic='force-dynamic';
export default async function PCBuilder({searchParams}:{searchParams:Promise<{build?:string}>}){const {build}=await searchParams;const auth=await supabaseServer();const user=build&&auth?(await auth.auth.getUser()).data.user:null;const saved=build&&user?.email?await prisma.pCBuild.findFirst({where:{id:build,user:{email:user.email,disabled:false}},include:{items:true}}):null;const products=await getProducts(true).catch(()=>null);if(!products)return <CatalogUnavailable/>;return <CinematicBuilder products={products} initialIds={saved?.items.map(i=>i.productId)} buildId={saved?.id} initialName={saved?.name}/>;}