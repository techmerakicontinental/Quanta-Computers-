import { AccountNav } from "@/components/account-nav";
import { supabaseServer } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await supabaseServer();
  const user = auth ? (await auth.auth.getUser()).data.user : null;
  if (user?.email) {
    const profile = await prisma.user.findUnique({
      where: { email: user.email },
      select: { disabled: true },
    });
    if (profile?.disabled) redirect("/login?error=disabled");
  }
  return user?.email ? (
    <>
      <AccountNav />
      {children}
    </>
  ) : (
    children
  );
}
