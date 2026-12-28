'use server';
import { registration, mobile } from '@/lib/registration';
import {prisma} from '@/lib/db';
import{z}from'zod';import{redirect}from'next/navigation';import{supabaseServer}from'@/lib/supabase/server';
const credentials=z.object({email:z.string().trim().email().max(254).toLowerCase(),password:z.string().min(1).max(128)});
function confirmationUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const site = configured?.startsWith("https://") ? configured :
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL :
    process.env.NODE_ENV === "production" ? "https://quanta-computures.vercel.app" :
    configured || "http://localhost:3000";
  return new URL("/login", site).href;
}

function destination(form: FormData) {
  const next = form.get('next');
  return next === 'reviews' || next === 'wishlist' || next === 'checkout' ? next : '';
}
function authError(code?: string, status?: number) {
  if (status === 429) return 'limited';
  if (!status || status >= 500) return "unavailable";
  if (code === 'email_not_confirmed') return 'unconfirmed';
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit') return 'limited';
  return 'credentials';
}
export async function signIn(form:FormData){const parsed=credentials.safeParse({email:form.get('email'),password:form.get('password')});if(!parsed.success)redirect('/login?error=invalid&next='+destination(form));const client=await supabaseServer();if(!client)redirect('/login?error=setup');const{data,error}=await client.auth.signInWithPassword(parsed.data);if(error)redirect('/login?error='+authError(error.code,error.status)+'&next='+destination(form));const phone = mobile.safeParse(data.user.user_metadata?.phone);
const row=await prisma.user.upsert({where:{email:data.user.email!},create:{email:data.user.email!,profile:phone.success?{create:{phone:phone.data}}:undefined,name:typeof data.user.user_metadata?.name==='string'?data.user.user_metadata.name.slice(0,100):null},update:{}}).catch(()=>null);if(!row){await client.auth.signOut({scope:'local'});redirect('/login?error=unavailable');}if(row.disabled){await client.auth.signOut();redirect('/login?error=credentials');}if(['ADMIN','SUPER_ADMIN','INVENTORY_MANAGER','ORDER_MANAGER'].includes(data.user?.app_metadata?.role))redirect('/admin');const profile=await prisma.userProfile.findUnique({where:{userId:row.id}});const next=destination(form);redirect(next==='reviews'?'/#reviews':next==='checkout'?'/checkout':next==='wishlist'?'/account/wishlist':row.name && profile?.phone ? '/account' : '/account/profile?welcome=1')}
export async function signUp(form: FormData) {
  const next = destination(form);
  const parsed = registration.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect('/register?error=invalid&next=' + next);
  const client = await supabaseServer();
  if (!client) redirect('/register?error=setup&next=' + next);
  const {firstName, lastName, email, password, phone, dob} = parsed.data;
  const name = firstName + ' ' + lastName;
  const {data,error} = await client.auth.signUp({
    email, password,
    options: {
      emailRedirectTo: confirmationUrl(),
      data: {name, first_name:firstName, last_name:lastName, phone, date_of_birth:dob}
    }
  });
  if (error) redirect('/register?error=' + authError(error.code,error.status) + '&next=' + next);
  if (data.session && data.user?.email) {
    await prisma.user.upsert({
      where:{email}, create:{email,name,profile:{create:{phone}}}, update:{}
    }).catch(async () => {
      await client.auth.signOut({scope:'local'});
      redirect('/login?error=unavailable');
    });
    redirect(next==='reviews'?'/#reviews':next==='checkout'?'/checkout':next==='wishlist'?'/account/wishlist':'/account/profile?welcome=1');
  }
  redirect('/login?registered=1&next=' + next);
}
export async function signOut(){const client=await supabaseServer();if(client)await client.auth.signOut();redirect('/')}
