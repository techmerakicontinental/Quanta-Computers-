import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { roles, permitted, type Section, type AdminRole } from "./permissions";
export async function requireAdmin(section: Section = "dashboard") {
  const auth = await supabaseServer();
  const user = auth ? (await auth.auth.getUser()).data.user : null;
  if (!user?.email) redirect("/admin/login");
  const role = String(user.app_metadata?.role ?? "");
  if (!roles.some((r) => r === role)) redirect("/admin/login?error=denied");
  const profile = await prisma.user.findUnique({
    where: { email: user.email },
    select: { disabled: true, role:true },
  });
  if (profile?.disabled) redirect("/admin/login?error=denied");
  if (!permitted(role, section))
    throw new Error("You do not have permission for this operation.");
  if(profile?.role!==role) await prisma.user.upsert({
    where: { email: user.email },
    create: { email: user.email, role: role as AdminRole },
    update: { role: role as AdminRole },
  });
  return { id: user.id, email: user.email, role: role as AdminRole };
}
