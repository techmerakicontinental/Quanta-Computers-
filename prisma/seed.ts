import {PrismaClient} from '@prisma/client';
import {products} from '../lib/catalog';
const prisma=new PrismaClient();
const rows=products.map(p=>[p.brand,p.slug,p.name,p.category,p.price,p.stock,{...(p.compatibility??{}),sample:p.sample}] as const);
async function main(){for(const [brand,slug,name,category,price,quantity,specs]of rows){const cat=await prisma.category.upsert({where:{slug:category.toLowerCase()},update:{},create:{name:category,slug:category.toLowerCase()}});const br=await prisma.brand.upsert({where:{slug:brand.toLowerCase().replace(/[^a-z0-9]+/g,'-')},update:{},create:{name:brand,slug:brand.toLowerCase().replace(/[^a-z0-9]+/g,'-')}});const p=await prisma.product.upsert({where:{slug},update:{},create:{slug,name,description:`Sample development listing for ${name}. Verify product details, pricing, and actual inventory before publication.`,price,categoryId:cat.id,brandId:br.id,isSample:true,isPublished:process.env.SEED_DEMO_PUBLISHED==='true'}});await prisma.inventory.upsert({where:{productId:p.id},update:{},create:{productId:p.id,quantity}});for(const [key,value]of Object.entries(specs))await prisma.productSpecification.upsert({where:{productId_key:{productId:p.id,key}},update:{value:String(value)},create:{productId:p.id,key,value:String(value)}})}}
main().finally(()=>prisma.$disconnect());

