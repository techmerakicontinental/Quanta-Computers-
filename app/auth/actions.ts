'use server';
import {prisma} from '@/lib/db';
import{z}from'zod';import{redirect}from'next/navigation';import{supabaseServer}from'@/lib/supabase/server';
const credentials=z.object({email:z.string().trim().email().max(254).toLowerCase(),password:z.string().min(1).max(128)});
function destination(form: FormData) {
  const next = form.get('next');
  return next === 'wishlist' || next === 'checkout' ? next : '';
}
function authError(code?: string) {
  if (code === 'email_not_confirmed') return 'unconfirmed';
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit') return 'limited';
  return 'credentials';
}
export async function signIn(form:FormData){const parsed=credentials.safeParse({email:form.get('email'),password:form.get('password')});if(!parsed.success)redirect('/login?error=invalid&next='+destination(form));const client=await supabaseServer();if(!client)redirect('/login?error=setup');const{data,error}=await client.auth.signInWithPassword(parsed.data);if(error)redirect('/login?error='+authError(error.code)+'&next='+destination(form));const row=await prisma.user.upsert({where:{email:data.user.email!},create:{email:data.user.email!},update:{}});if(row.disabled){await client.auth.signOut();redirect('/login?error=credentials');}if(['ADMIN','SUPER_ADMIN','INVENTORY_MANAGER','ORDER_MANAGER'].includes(data.user?.app_metadata?.role))redirect('/admin');const profile=await prisma.userProfile.findUnique({where:{userId:row.id}});const next=destination(form);redirect(next==='checkout'?'/checkout':next==='wishlist'?'/account/wishlist':row.name && profile?.phone ? '/account' : '/account/profile?welcome=1')}
export async function signUp(form:FormData){const parsed=credentials.extend({password:z.string().min(8).max(128),name:z.string().trim().min(1).max(100)}).safeParse({email:form.get('email'),password:form.get('password'),name:form.get('name')});if(!parsed.success)redirect('/register?error=invalid&next='+destination(form));const client=await supabaseServer();if(!client)redirect('/register?error=setup');const{data,error}=await client.auth.signUp({email:parsed.data.email,password:parsed.data.password,options:{data:{name:parsed.data.name}}});if(error)redirect('/register?error='+authError(error.code)+'&next='+destination(form));if(data.user?.identities?.length)await prisma.user.upsert({where:{email:parsed.data.email},create:{email:parsed.data.email,name:parsed.data.name},update:{}});if(data.session){const next=destination(form);redirect(next==='checkout'?'/checkout':next==='wishlist'?'/account/wishlist':'/account/profile?welcome=1');}redirect('/login?registered=1&next='+destination(form))}
export async function signOut(){const client=await supabaseServer();if(client)await client.auth.signOut();redirect('/')}
