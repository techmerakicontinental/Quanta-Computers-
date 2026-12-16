import Link from "next/link";
import { requireCustomer } from "@/lib/customer";
import { prisma } from "@/lib/db";
import { ProfileForm } from "@/components/profile-form";
import { signOut } from "@/app/auth/actions";

export default async function Profile() {
  const user = await requireCustomer();
  const address = await prisma.address.findFirst({
    where: { userId: user.id, isDefault: true },
    select: { line1: true, city: true, state: true, postalCode: true },
  });
  return <div className="shell">
    <div className="shophead">
      <Link href="/account" className="textblue">← My account</Link>
      <h1>{user.profile?.phone ? "My profile" : "Complete your profile"}</h1>
    </div>
    <ProfileForm name={user.name ?? ""} email={user.email} phone={user.profile?.phone ?? ""} address={address}/>
    <form action={signOut}><button className="btn secondary">Sign out</button></form>
  </div>;
}
