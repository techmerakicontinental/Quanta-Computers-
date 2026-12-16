import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { supabaseServer } from "@/lib/supabase/server";

export const customer = cache(async () => {
  const auth = await supabaseServer();
  const user = auth && (await auth.auth.getUser()).data.user;
  if (!user?.email) return null;
  const account = await prisma.user.findUnique({
    where: { email: user.email },
    select: {
      id: true, name: true, email: true, disabled: true,
      profile: { select: { phone: true } },
      wishlist: { select: { items: { select: { productId: true } } } },
    },
  });
  return account?.disabled ? null : account;
});

export async function requireCustomer() {
  const account = await customer();
  if (!account) redirect("/login");
  return account;
}
