import Link from "next/link";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireAdmin} from "@/lib/admin/auth";
import {prisma} from "@/lib/db";
import {statuses} from "@/lib/inquiry";

async function updateStatus(form:FormData) {
  "use server";
  const actor=await requireAdmin("inquiries");
  const {id,status}=z.object({id:z.string().cuid(),status:z.enum(statuses)}).parse(Object.fromEntries(form));
  await prisma.$transaction([
    prisma.pcInquiry.update({where:{id},data:{status}}),
    prisma.adminActivity.create({data:{actorId:actor.id,actorEmail:actor.email,action:"Inquiry status updated",recordId:id,details:{status}}})
  ]);
  revalidatePath("/admin/inquiries");
}

export default async function Inquiries({searchParams}:{searchParams:Promise<{page?:string;status?:string}>}) {
  await requireAdmin("inquiries");
  const query=await searchParams;
  const status=statuses.find(s=>s===query.status);
  const page=z.coerce.number().int().min(1).max(100000).catch(1).parse(query.page);
  const rows=await prisma.pcInquiry.findMany({where:{status},orderBy:[{createdAt:"desc"},{id:"desc"}],take:21,skip:(page-1)*20});
  const url=(n:number)=>"/admin/inquiries?page="+n+"&status="+(status??"");
  return <section className="inquiry-list">
    <nav>{["All",...statuses].map(s=><Link key={s} href={"/admin/inquiries?status="+s} aria-current={(status??"All")===s?"page":undefined}>{s}</Link>)}</nav>
    {!rows.length && <p>No PC inquiries in this view.</p>}
    {rows.slice(0,20).map(r=><article key={r.id}>
      <div><strong>{r.name}</strong><br/><a href={"tel:+91"+r.phone}>+91 {r.phone}</a><br/>{r.email ? <a href={"mailto:"+r.email}>{r.email}</a> : <small>Email not provided</small>}</div>
      <div><strong>{r.purpose}</strong><br/>{r.budget} · {r.timing}<br/>
      <small>{r.createdAt.toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST</small></div>
      <form action={updateStatus}>
        <input type="hidden" name="id" value={r.id}/>
        <select key={r.status} name="status" defaultValue={r.status} aria-label={"Status for "+r.name}>{statuses.map(s=><option key={s}>{s}</option>)}</select>
        <button>Save</button>
      </form>
    </article>)}
    <nav>{page>1&&<Link href={url(page-1)}>Previous</Link>}{rows.length>20&&<Link href={url(page+1)}>Next</Link>}</nav>
  </section>;
}
