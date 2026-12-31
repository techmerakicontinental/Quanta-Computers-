export function brandCounts(products: {brand:string}[]) {
 const counts=new Map<string,number>();
 for(const {brand} of products){
 if(brand && brand!=="Unspecified")counts.set(brand,(counts.get(brand)??0)+1);
 }
 return Array.from(counts,([name,count])=>({name,count})).sort((a,b)=>a.name.localeCompare(b.name,"en"));
}
