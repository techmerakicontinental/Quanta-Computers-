import Link from "next/link";
import { RegisterForm } from "@/components/register-form";
export default async function Register({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; save?: string; error?: string }>;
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
        <div className="eyebrow">JOIN QUANTA</div>
        <h1>Create an account</h1>
        <p className="sub">
          Create an account for saved builds and order history.
        </p>
        <RegisterForm key={q.error} next={next} error={q.error} />
        <p className="spec" style={{ marginTop: 16 }}>
          Already registered?{" "}
          <Link
            href={next ? "/login?next=" + next : "/login"}
            className="textblue"
          >
            Sign in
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
