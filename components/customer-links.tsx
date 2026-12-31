"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, ShoppingBag, UserRound, X } from "lucide-react";
import { useCart } from "@/store/cart";
import { setFavorite } from "@/app/account/actions";

const IntroActive = createContext(false);
const Favorites = createContext<string[] | null>(null);

export function CustomerProvider({value, children}:{value:string[] | null; children:React.ReactNode}) {
  const path = usePathname();
  const [intro, setIntro] = useState(() => path === "/");
  useEffect(() => {
    if (!intro) return;
    if (window.location.hash || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {setIntro(false);return;}
    const timer = window.setTimeout(() => setIntro(false), 3100);
    return () => window.clearTimeout(timer);
  }, [intro]);

  return <IntroActive.Provider value={intro}>
    {intro && <div className="quanta-intro" role="status"
      onAnimationEnd={event => {
        if (event.target === event.currentTarget) setIntro(false);
      }}>
      <div className="loading-wave" aria-hidden="true">
        {Array.from("QUANTA COMPUTUERS", (letter, index) => (
          <span key={index} style={{animationDelay: (index * 52 - 1980) + "ms"}}>{letter}</span>
        ))}
      </div>
      <span className="sr-only">Loading Quanta Computuers</span>
    </div>}
    <Favorites.Provider value={value}>{children}</Favorites.Provider>
  </IntroActive.Provider>;
}

export function CustomerLinks() {
  const favorites = useContext(Favorites);
  const path = usePathname();
  const intro = useContext(IntroActive);
  const modal = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false);
  const count = useCart(s => s.items.reduce((n, item) => n + item.quantity, 0));
  useEffect(() => {
    setReady(true);
    const dialog = modal.current;
    if (intro || favorites || !dialog || /^\/(admin|login|register|auth|account|checkout|cart|pc-builder|custom-pcs)(\/|$)/.test(path)) return;
    try {
      if (sessionStorage.getItem("quanta-welcome")) return;
      dialog.showModal();
      sessionStorage.setItem("quanta-welcome", "seen");
    } catch { /* Browsing still works when storage is disabled. */ }

  }, [favorites, path, intro]);
  const syncing = useRef(false);
  const [syncFailed, setSyncFailed] = useState(false);
  useEffect(() => {
    if (!favorites || syncing.current || path.startsWith("/admin")) return;
    let id: string | null;
    try { id = sessionStorage.getItem("quanta-pending-heart"); } catch { return; }
    if (!id) return;
    if (favorites.includes(id)) {
      sessionStorage.removeItem("quanta-pending-heart");
      return;
    }
    syncing.current = true;
    setFavorite(id, true).then(ok => {
      sessionStorage.removeItem("quanta-pending-heart");
      setSyncFailed(!ok);
    }).catch(() => setSyncFailed(true)).finally(() => { syncing.current = false; });
  }, [favorites, path]);
  const close = () => modal.current?.close();
  return <>
    <div className="customer-links">
      <Link href={favorites ? "/account/profile" : "/login"}><UserRound size={17}/>{favorites ? "My Profile" : "Sign in"}</Link>
      <Link href={favorites ? "/account/wishlist" : "/login?next=wishlist"}><Heart size={17}/>Wishlist{favorites?.length ? <b>{favorites.length}</b> : null}</Link>
      <Link href="/cart"><ShoppingBag size={17}/>Cart{ready && count > 0 && <b>{count}</b>}</Link>
    </div>
    {syncFailed && <span role="alert">Could not save that item. Try again from the shop.</span>}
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
        if (!favorites) {
          try { sessionStorage.setItem("quanta-pending-heart", id); }
          catch { setError(true); return; }
          return router.push("/login?next=wishlist&save=1");
        }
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
