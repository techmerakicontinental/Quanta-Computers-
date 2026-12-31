import Link from "next/link";
export default function About() {
  return (
    <div className="shell">
      <div className="shophead">
        <div className="eyebrow">ABOUT QUANTA</div>
        <h1>Technology deserves the right expertise.</h1>
        <p className="sub">
          Quanta Computures brings individual hardware, complete systems and
          custom PC planning together. Compare a single upgrade, plan a gaming
          PC or choose parts for editing and professional work.
        </p>
      </div>
      <div className="qcRoutes">
        {[
          [
            "Upgrade a component",
            "Compare parts by brand, price and availability. Open a listing for its specifications and photos.",
            "/shop",
          ],
          [
            "Plan a complete PC",
            "Start with a processor or adapt a sample configuration. Build Lab tracks your total and checks the specifications available for selected parts.",
            "/pc-builder",
          ],
          [
            "Explore a finished build",
            "See the cooling layout, graphics card and cable routing in our Afterglow film.",
            "/recent-builds",
          ],
          [
            "Get help with a purchase",
            "Find order information, shipping policies and answers to common build questions.",
            "/faq",
          ],
        ].map(([title, copy, url], i) => (
          <Link key={url} href={url}>
            <div
              className="qcAboutShot"
              style={{
                backgroundImage:
                  "url(/afterglow/" +
                  ["2527", "2530", "2541", "view-2549"][i] +
                  ".webp)",
              }}
            />
            <h2>{title} ↗</h2>
            <p>{copy}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
