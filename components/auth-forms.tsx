import { signIn } from "@/app/auth/actions";
export function LoginForm({ error, next }: { error?: string; next?: string }) {
  return (
    <form action={signIn} className="filters" style={{ maxWidth: 430 }}>
      <input type="hidden" name="next" value={next ?? ""} />
      <label>
        Email
        <input
          className="search"
          style={{ width: "100%" }}
          type="email"
          name="email"
          autoComplete="email"
          required
        />
      </label>
      <label>
        Password
        <input
          className="search"
          style={{ width: "100%" }}
          type="password"
          name="password"
          autoComplete="current-password"
          minLength={1}
          required
        />
      </label>
      {error && (
        <p role="alert" className="spec">
          {error === "unavailable"
            ? "Account service is temporarily unavailable. Please try again later."
            : error === "unconfirmed"
              ? "Confirm your email before signing in."
              : error === "limited"
                ? "Too many attempts. Please wait a few minutes and try again."
                : error === "setup"
                  ? "Sign-in is not available in this preview. You can still browse hardware."
                  : error === "invalid"
                    ? "Enter your email and password."
                    : "Sign in failed. Check your credentials and try again."}
        </p>
      )}
      <button className="btn" type="submit">
        Sign in
      </button>
    </form>
  );
}
