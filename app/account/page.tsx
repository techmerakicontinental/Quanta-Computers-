import { customer } from "@/lib/customer";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
export const dynamic = "force-dynamic";
export default async function Account() {
  const account = await customer();
  const client = await supabaseServer();
  const {
    data: { user },
  } = client ? await client.auth.getUser() : { data: { user: null } };
  return (
    <div className="shell">
      <div className="shophead">
        <div className="eyebrow">YOUR QUANTA</div>
        <h1>Customer account</h1>
        <p className="sub">
          Find your orders, update delivery details and return to saved builds.
        </p>
      </div>
      {user ? (
        <div className="banner">
          <div>
            <h2>Welcome, {account?.name ?? user.email}</h2>
            <p>{user.email}</p>
          </div>
          <form action={signOut}>
            <button className="btn secondary">Sign out</button>
          </form>
        </div>
      ) : (
        <div className="empty">
          <h2>Sign in to your account</h2>
          <p>Manage your Quanta customer account.</p>
          <Link href="/login" className="btn">
            Sign in
          </Link>
          <p>
            <Link className="textblue" href="/register">
              Create account
            </Link>
          </p>
        </div>
      )}
      <div className="grid section">
        {[
          ["Orders", "/account/orders"],
          ["Profile", "/account/profile"],
          ["Addresses", "/account/addresses"],
          ["Wishlist", "/account/wishlist"],
          ["Saved PC builds", "/account/saved-builds"],
        ].map(([title, url]) => (
          <Link className="cat" href={url} key={url}>
            {title}
          </Link>
        ))}
      </div>
    </div>
  );
}
