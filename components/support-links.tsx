import Link from "next/link";
export function SupportLinks() {
  return (
    <nav className="qcTrail qcSupport" aria-label="Customer care">
      {[
        ["Help centre", "faq"],
        ["Order history", "account/orders"],
        ["Shipping", "shipping-policy"],
        ["Returns & warranty", "return-policy"],
        ["Contact", "contact"],
        ["Privacy", "privacy-policy"],
        ["Terms", "terms"],
      ].map(([label, route]) => (
        <Link key={route} href={"/" + route}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
