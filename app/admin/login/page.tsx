import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { supabaseServer } from "@/lib/supabase/server";
import { adminSignIn } from "./actions";
export const metadata = {
  title: "Administrator sign in",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const client = await supabaseServer();
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (
    (await searchParams).error !== "denied" && user &&
    ["ADMIN", "SUPER_ADMIN", "INVENTORY_MANAGER", "ORDER_MANAGER"].includes(
      user.app_metadata?.role,
    )
  )
    redirect("/admin");
  const { error } = await searchParams;
  return (
    <section className="admin-login"
      style={{
        background: "var(--ice)",
        color: "#18384d",
        padding: "65px 20px",
        minHeight: "65vh",
      }}
    >
      <div
        style={{
          maxWidth: 440,
          margin: "auto",
          background: "#fff",
          border: "1px solid #d8e5ef",
          borderRadius: 18,
          padding: 32,
          boxShadow: "0 15px 50px #244a6410",
        }}
      >
        <ShieldCheck size={32} color="#1687b6" />
        <p style={{ fontSize: 10, letterSpacing: 2, color: "#52758d" }}>
          QUANTA COMPUTURES · ADMINISTRATION
        </p>
        <h1 style={{ fontSize: 30 }}>Admin sign in</h1>
        <p style={{ color: "#657e90", lineHeight: 1.7, fontSize: 14 }}>
          Access your store administration account.
        </p>
        <form action={adminSignIn}>
          <label style={{ display: "block", fontSize: 13, marginTop: 20 }}>
            Admin email
            <input
              name="email"
              type="email"
              required
              autoComplete="username"
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                border: "1px solid #c6d9e6",
                borderRadius: 7,
                background: "#fff",
                color: "#18384d",
                marginTop: 8,
              }}
            />
          </label>
          <label style={{ display: "block", fontSize: 13, marginTop: 18 }}>
            Password
            <input
              name="password"
              type="password"
              minLength={8}
              maxLength={128}
              required
              autoComplete="current-password"
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                border: "1px solid #c6d9e6",
                borderRadius: 7,
                background: "#fff",
                color: "#18384d",
                marginTop: 8,
              }}
            />
          </label>
          {error && (
            <p
              role="alert"
              style={{ color: "#a12c32", fontSize: 13, lineHeight: 1.6 }}
            >
              {error === "setup"
                ? "Sign-in is temporarily unavailable."
                : error === "denied"
                  ? "This account does not have administrator access."
                  : "Unable to sign in. Check your email and password."}
            </p>
          )}
          <button
            type="submit"
            className="btn"
            style={{ width: "100%", justifyContent: "center", marginTop: 24 }}
          >
            Sign in to administration
          </button>
        </form>
        <Link
          href="/login"
          style={{
            display: "block",
            fontSize: 12,
            color: "#34738f",
            marginTop: 22,
          }}
        >
          Customer sign in →
        </Link>
      </div>
    </section>
  );
}
