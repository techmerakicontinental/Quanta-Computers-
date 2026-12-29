import type {Product} from './catalog';

const platforms = {
  amd:['ryzen-7-7800x3d','b650-wifi-motherboard','radeon-rx-7800-xt'],
  intel:['core-i7-14700k','z790-wifi-motherboard','geforce-rtx-4070-super']
};
const common=['32gb-ddr5-6000','1tb-nvme-ssd','850w-gold-psu','airflow-atx-case','dual-tower-air-cooler'];

export function starters(products:Product[]){
  return Object.entries(platforms).flatMap(([key,platform])=>{
    const items=[...platform,...common].map(slug=>products.find(p=>p.slug===slug));
    const parts=items.filter((p):p is Product=>!!p);
    if(parts.length!==items.length)return [];
    return [{key,parts,total:parts.reduce((sum,p)=>sum+p.price,0)}];
  });
}
