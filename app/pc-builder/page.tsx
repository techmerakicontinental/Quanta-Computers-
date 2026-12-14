import type {Metadata} from 'next';
import {CinematicBuilder} from '@/components/cinematic-builder';
import {getProducts} from '@/lib/products';
export const metadata:Metadata={title:'Custom PC Builder'};
export const dynamic='force-dynamic';
export default async function PCBuilder(){return <CinematicBuilder products={await getProducts()}/>;}
