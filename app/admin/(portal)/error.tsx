"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="admin-empty">
      <h2>Unable to load this page</h2>
      <p>
        Your session may have expired, your role may not permit access, or the
        database may be unavailable.
      </p>
      <button onClick={reset}>Try again</button>
      <Link href="/admin/login">Sign in again</Link>
    </div>
  );
}
