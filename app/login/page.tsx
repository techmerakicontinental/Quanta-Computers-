import Link from "next/link";
import { LoginForm } from "@/components/auth-forms";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    save?: string;
    error?: string;
    code?: string;
    registered?: string;
  }>;
}) {
  const q = await searchParams;
  const next =
    q.next === "reviews" || q.next === "wishlist" || q.next === "checkout"
      ? q.next
      : "";
  return (
    <div className="shell qcAccess">
      <div className="qcAccessArt">
        <Link href="/recent-builds">Explore Afterglow ↗</Link>
      </div>
      <div className="shophead">
        <div className="eyebrow">WELCOME BACK</div>
        <h1>Sign in</h1>
        <p className="sub">
          {next === "wishlist"
            ? q.save
              ? "Sign in to save the selected product to your wishlist."
              : "Sign in to see your wishlist."
            : next === "checkout"
              ? "Sign in to continue to checkout."
              : "Sign in securely with your Quanta customer account."}
        </p>
        {q.registered && (
          <p className="spec">
            Check your email for the confirmation link, then return here to sign
            in.
          </p>
        )}
        {q.code && (
          <p role="status">Sign in to finish setting up your profile.</p>
        )}
        <LoginForm next={next} error={q.error} />
        <p className="spec" style={{ marginTop: 16 }}>
          New to Quanta?{" "}
          <Link
            href={next ? "/register?next=" + next : "/register"}
            className="textblue"
          >
            Create an account
          </Link>
        </p>
        <nav className="qcTrail">
          <Link href="/privacy-policy">Privacy policy</Link>
          <Link href="/terms">Terms of service</Link>
          <Link href="/faq">Help centre</Link>
        </nav>
      </div>
    </div>
  );
}
