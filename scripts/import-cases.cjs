const fs=require('node:fs')
const db=new(require('@prisma/client').PrismaClient)()
const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim()
function extract(p){
 const name=clean(p.name)
 const brand=name.match(/^(Ant Esports|Cooler Master|Lian Li|COCO Sports|ICE MASTER|TAG Gamerz|\S+)/i)[0]
 const fields={}
 for(const row of (p.description+p.short_description).matchAll(/<(tr|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)){
   const cells=row[1]==='tr'?[...row[2].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(m=>clean(m[1])):clean(row[2]).split(/ *: */)
   const key=cells.shift(),value=cells.join(' ')
   if(key&&key.length<55&&value&&value.length<160&&!/warranty|note|price/i.test(key))fields[key]=value
 }
 const find=re=>Object.entries(fields).find(([k])=>re.test(k))?.[1]||''
 const colors=s=>s.toLowerCase().match(/\b(white|black|grey|gray|pink|red|blue|silver|green|yellow|orange)\b/g)
 const color=[...new Set(colors(name)||colors(find(/^colou?r/i))||[])].join(' / ')
 const gpu=find(/gpu|graphic|vga/i).match(/\b([2345]\d\d)\s*mm/i)?.[1]
 const design=[name,find(/front panel/i),find(/case type|cabinet type/i)].join(' ')
 const caseDesign=/panoram|o11|fish.?tank|dual.chamber|seaview/i.test(design)?'panoramic':/mesh|airflow|flow/i.test(design)?'mesh':/glass/i.test(design)?'glass':'tower'
 if(!p.permalink.startsWith('https://thepcbuilderstore.com/')||p.prices.currency_code!=='INR')throw Error(name)
 const images=[...new Set(p.images.map(i=>'/cabinets/'+i.id+'.webp'))]
 if(!images.length||images.some(i=>!fs.existsSync('public'+i)))throw Error(name)
 return {id:'tpcb-cab-'+p.id,name,brand,images,price:Number(p.prices.price)/100,fields,specs:{sourceUrl:p.permalink,caseDesign,...color&&{color},...gpu&&{maxGpuLengthMm:gpu},...p.sku&&{sourceSku:p.sku}}}
}
async function main(){
 const rows=process.argv.slice(2).flatMap(f=>JSON.parse(fs.readFileSync(f,'utf8'))).map(extract)
 if(!rows.length||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('Check input pages')
 fs.writeFileSync('../quanta-cabinets.json',JSON.stringify(rows,null,2))
 console.log(rows.length,rows.filter(x=>x.specs.color).length,rows.filter(x=>x.specs.maxGpuLengthMm).length,[...new Set(rows.map(x=>x.brand))])
 if(process.env.IMPORT_CASES!=='yes')return
 await db.$transaction(async tx=>{
 const category=await tx.category.findUniqueOrThrow({where:{name:'Case'}})
 const existing=new Set((await tx.product.findMany({where:{id:{in:rows.map(x=>x.id)}},select:{id:true}})).map(x=>x.id))
 const fresh=rows.filter(x=>!existing.has(x.id))
 if(!fresh.length)return
 const brands=new Map((await tx.brand.findMany()).map(b=>[b.name.toLowerCase(),b.id]))
 const additions=[]
 for(const {brand:name} of fresh)if(!brands.has(name.toLowerCase())){
 const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),id='tpcb-brand-'+slug
 additions.push({name,id,slug});brands.set(name.toLowerCase(),id)
 }
 if(additions.length)await tx.brand.createMany({data:additions})
 await tx.product.createMany({data:fresh.map(({id,name,price,brand,fields})=>({id,name,price,slug:id,sku:id.toUpperCase(),categoryId:category.id,brandId:brands.get(brand.toLowerCase()),description:Object.entries(fields).map(pair=>pair.join(': ')).join('\n')||name,isPublished:false}))})
 await tx.inventory.createMany({data:fresh.map(x=>({productId:x.id,quantity:0}))})
 await tx.productImage.createMany({data:fresh.flatMap(x=>x.images.map((url,position)=>({productId:x.id,url,position,alt:x.name})))})
 await tx.productSpecification.createMany({data:fresh.flatMap(x=>Object.entries({...x.specs,builderPreview:'true'}).map(([key,value])=>({productId:x.id,key,value})))})
 console.log('Inserted',fresh.length)
 },{timeout:30000})
}
main().finally(()=>db.$disconnect())
