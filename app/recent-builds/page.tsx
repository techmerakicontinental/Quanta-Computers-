import Link from "next/link";
import { CustomerBuild } from "@/components/customer-build";
export const metadata = { title: "Recent PC builds" };
export default function RecentBuilds() {
  return (
    <div className="qcJournal">
      <section className="shell">
        <nav className="qcTrail">
          <Link href="/">Home</Link> / Recent builds
        </nav>
        <h1>
          Built with purpose.
          <br />
          <span>Made to perform.</span>
        </h1>
        <p>
          Explore Afterglow, a completed Quanta build. Switch between the film
          and close-ups to see how the hardware fits together.
        </p>
        <CustomerBuild />
        <h2>Inside Afterglow</h2>
        <dl className="qcFacts">
          {[
            ["Graphics", "Sapphire Pulse AMD Radeon"],
            [
              "Cooling",
              "Thermaltake liquid cooler with a top-mounted radiator",
            ],
            ["Memory", "Two illuminated modules"],
            [
              "Case",
              "Curved glass with three bottom fans, two side fans and a rear fan",
            ],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p>
          This system is sold. For a similar build, tell us your budget and the
          software or games you use.
        </p>
        <nav className="qcTrail">
          <Link href="/#pc-inquiry">Request a similar PC →</Link>
          <Link href="/pc-builder">Choose your own parts →</Link>
        </nav>
      </section>
    </div>
  );
}
