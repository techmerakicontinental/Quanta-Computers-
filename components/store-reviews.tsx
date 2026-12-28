import { prisma } from "@/lib/db";
import { ReviewPanel } from "./review-panel";

export async function StoreReviews({signedIn,products}:{signedIn:boolean;products:{id:string;name:string}[]}) {
  const where = {approved:true,product:{isPublished:true,category:{active:true}}};
  const data = await Promise.all([
    prisma.review.aggregate({where,_avg:{rating:true},_count:true}),
    prisma.review.findMany({where,orderBy:{createdAt:"desc"},take:30,select:{
      id:true,createdAt:true,rating:true,title:true,body:true,user:{select:{name:true}},product:{select:{name:true}}
    }})
  ]).catch(()=>null);
  if (!data) return null;
  const [stats,rows]=data;
  return <ReviewPanel products={products} signedIn={signedIn} count={stats._count} average={stats._avg.rating}
    reviews={rows.map(r=>({
      id:r.id, name:r.user.name?.trim().split(/\s+/)[0] || "Customer",
      date:r.createdAt.toLocaleDateString("en-IN",{dateStyle:"medium",timeZone:"Asia/Kolkata"}),
      rating:r.rating, product:r.product.name, text:[r.title,r.body].filter(Boolean).join(" · ")
    }))}/>;
}
