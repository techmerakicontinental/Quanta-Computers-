"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { UserRound, Heart, Box, Package, LayoutGrid } from "lucide-react";
const pages = [
  ["", "Overview", LayoutGrid],
  ["/profile", "Profile & address", UserRound],
  ["/orders", "Orders", Package],
  ["/wishlist", "Wishlist", Heart],
  ["/saved-builds", "Saved builds", Box],
] as const;
export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav className="accountRail shell" aria-label="Account">
      {pages.map(([part, label, Icon]) => {
        const href = "/account" + part;
        return (
          <Link
            key={href}
            href={href}
            aria-current={
              pathname === href ||
              (part === "/orders" && pathname.startsWith(href + "/"))
                ? "page"
                : undefined
            }
          >
            <Icon size={17} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
