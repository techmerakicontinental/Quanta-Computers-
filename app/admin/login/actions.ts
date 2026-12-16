"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
const credentials = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});
export async function adminSignIn(form: FormData) {
  const parsed = credentials.safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) redirect("/admin/login?error=credentials");
  const client = await supabaseServer();
  if (!client) redirect("/admin/login?error=setup");
  const { data, error } = await client.auth.signInWithPassword(parsed.data);
  if (error || !data.user) redirect("/admin/login?error=credentials");
  if (
    !["ADMIN", "SUPER_ADMIN", "INVENTORY_MANAGER", "ORDER_MANAGER"].includes(
      data.user.app_metadata?.role,
    )
  ) {
    await client.auth.signOut();
    redirect("/admin/login?error=denied");
  }
  redirect("/admin");
}
