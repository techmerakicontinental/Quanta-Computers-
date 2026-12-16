"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, ShoppingBag, UserRound, X } from "lucide-react";
import { useCart } from "@/store/cart";
import { setFavorite } from "@/app/account/actions";

const Favorites = createContext<string[] | null>(null);

export function CustomerProvider({value, children}:{value:string[] | null; children:React.ReactNode}) {
  return <Favorites.Provider value={value}>{children}</Favorites.Provider>;
}

export function CustomerLinks() {
  const favorites = useContext(Favorites);
  const path = usePathname();
  const modal = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false);
  const count = useCart(s => s.items.reduce((n, item) => n + item.quantity, 0));
  useEffect(() => {
    setReady(true);
    const dialog = modal.current;
    if (favorites || !dialog || /^\/(admin|login|register|auth|account|checkout|cart)(\/|$)/.test(path)) return;
    try {
      if (localStorage.getItem("quanta-welcome")) return;
      dialog.showModal();
      localStorage.setItem("quanta-welcome", "seen");
    } catch { /* Browsing still works when storage is disabled. */ }
  }, [favorites, path]);
  const close = () => modal.current?.close();
  return <>
    <div className="customer-links">
      <Link href={favorites ? "/account/profile" : "/login"}><UserRound size={17}/>{favorites ? "My Profile" : "Sign in"}</Link>
      <Link href="/account/wishlist"><Heart size={17}/>Wishlist{favorites?.length ? <b>{favorites.length}</b> : null}</Link>
      <Link href="/cart"><ShoppingBag size={17}/>Cart{ready && count > 0 && <b>{count}</b>}</Link>
    </div>
    {!favorites && <dialog ref={modal} aria-labelledby="welcome-title" className="welcome-dialog">
      <button aria-label="Close" onClick={close}><X size={18}/></button>
      <div className="eyebrow">QUANTA COMPUTURES</div>
      <h2 id="welcome-title">Welcome to Quanta</h2>
      <p>Sign in to save your wishlist, manage your profile and revisit your PC builds.</p>
      <Link className="btn" href="/login" onClick={close}>Sign in</Link>
      <Link className="btn secondary" href="/register" onClick={close}>Create account</Link>
      <button onClick={close}>Continue as guest</button>
    </dialog>}
  </>;
}

export function FavoriteButton({ id, label = false }: { id: string; label?: boolean }) {
  const favorites = useContext(Favorites);
  const saved = favorites?.includes(id) ?? false;
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);
  const router = useRouter();
  return <>
    <button type="button" disabled={busy} aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      className={label ? "btn secondary" : "iconbtn"}
      onClick={() => {
        if (!favorites) return router.push("/login");
        start(async () => {
          try { setError(!await setFavorite(id, !saved)); }
          catch { setError(true); }
        });
      }}>
      <Heart size={16} fill={saved ? "currentColor" : "none"}/>
      {label && (saved ? "Remove from wishlist" : "Wishlist")}
    </button>
    {error && <small role="alert">Unable to update wishlist. Refresh and try again.</small>}
  </>;
}
