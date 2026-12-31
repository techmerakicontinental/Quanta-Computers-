import Link from "next/link";
import type { starters } from "@/lib/starters";
import {
  ArrowRight,
  ArrowDown,
  Gamepad2,
  Film,
  Cpu,
  Laptop,
} from "lucide-react";
import s from "./custom-guide.module.css";

const needs = [
  [
    Gamepad2,
    "Gaming",
    "Match the GPU to your display resolution. For competitive games, share your target refresh rate and favourite titles.",
  ],
  [
    Film,
    "Editing & 3D",
    "Check which GPU your software supports. Plan memory around project size and reserve fast storage for working files.",
  ],
  [
    Cpu,
    "Local AI",
    "Check the video memory needed for your model, precision and context length before choosing a graphics card.",
  ],
  [
    Laptop,
    "Work & development",
    "Count your displays, virtual machines and parallel tasks. Check display outputs, CPU cores and memory together.",
  ],
] as const;

export function CustomGuide({
  presets,
}: {
  presets: ReturnType<typeof starters>;
}) {
  return (
    <div className={s.guide}>
      <section className={s.hero}>
        <div className={s.wrap}>
          <small>Quanta Computers &nbsp; / &nbsp; Custom PCs</small>
          <h1>
            A PC built around
            <br />
            <span>your performance.</span>
          </h1>
          <p>
            Pick a starting configuration or choose every component yourself.
            See the total change as you build.
          </p>
          <div className={s.actions}>
            <a href="#configure-pc">
              Choose parts <ArrowDown size={17} />
            </a>
            <Link href="/#pc-inquiry">
              Get a quote <ArrowRight size={17} />
            </Link>
          </div>
        </div>
        <a className={s.caption} href="#quanta-showcase">
          Afterglow &nbsp; / &nbsp; View the build ↘
        </a>
      </section>
      <section className={s.wrap}>
        <small>01 &nbsp; / &nbsp; Build Lab</small>
        <h2>
          Choose a <span>starting point.</span>
        </h2>
        <p style={{ marginBottom: 20 }}>
          Photos show our Afterglow build for reference. Each parts list below
          describes its own configuration.
        </p>
        <div className={s.cards}>
          <a href="#configure-pc">
            <div
              className={s.shot}
              style={{ backgroundImage: "url(/afterglow/2541.webp)" }}
            />
            <small>Blank build</small>
            <h3>From scratch</h3>
            <p>
              Start with your processor, then compare boards, graphics, cooling
              and more in the live builder.
            </p>
            <b>
              Start building <ArrowRight />
            </b>
          </a>
          {presets.map(({ key, parts, total }) => (
            <a key={key} href={"/pc-builder?starter=" + key + "#configure-pc"}>
              <div
                className={s.shot}
                style={{
                  backgroundImage:
                    key === "amd"
                      ? "url(/afterglow/2527.webp)"
                      : "url(/afterglow/2530.webp)",
                }}
              />
              <small>
                {parts.some((p) => p.sample)
                  ? "Sample configuration"
                  : "Starter configuration"}
              </small>
              <h3>{key === "amd" ? "AMD Ryzen" : "Intel Core"}</h3>
              <p>
                {parts[0].name}
                <br />
                {parts[1].name}
                <br />
                {parts[2].name}
                <br />
                {parts[3].name}
                {parts.slice(4).map((p) => (
                  <span style={{ display: "block" }} key={p.id}>
                    {p.name}
                  </span>
                ))}
              </p>
              <b>
                ₹{total.toLocaleString("en-IN")}{" "}
                <ArrowRight aria-label="Customise" />
              </b>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
export function CustomAdvice() {
  return (
    <section className={s.guide}>
      <div className={s.wrap}>
        <small>Build Lab &nbsp; / &nbsp; Component guide</small>
        <h2>
          What will you <span>run?</span>
        </h2>
        <div className={s.needs}>
          {needs.map(([Icon, title, text]) => (
            <div key={title}>
              <Icon color="#50d8ff" />
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
        <div className={s.actions}>
          <Link href="/#pc-inquiry">
            Request a parts list <ArrowRight size={17} />
          </Link>
          <a href="#configure-pc">Back to Build Lab ↑</a>
        </div>
      </div>
    </section>
  );
}
export function CustomFAQ() {
  return (
    <section className={s.guide}>
      <div className={s.wrap}>
        <small>Quanta &nbsp; / &nbsp; Before you order</small>
        <h2>
          Build <span>questions.</span>
        </h2>
        {[
          [
            "Can I change a starter build?",
            "Yes. Open the AMD or Intel configuration and select a component to replace it. The total updates with your choices. Sample configurations are for planning.",
          ],
          [
            "Can I reuse parts I already own?",
            "Send Quanta the exact model numbers through the contact page. Include your case, power supply and any parts you want to keep so the team can check fit and connectors.",
          ],
          [
            "Does the 3D preview show my exact PC?",
            "The preview illustrates component placement. Check the product listings for exact dimensions, colours and included accessories.",
          ],
          [
            "How do I get a personalised quote?",
            "Choose your main use, budget and buying timeline in the quote form. Include your contact details so Quanta can discuss your requirements.",
          ],
        ].map(([title, text]) => (
          <details key={title}>
            <summary>{title}</summary>
            <p>{text}</p>
          </details>
        ))}
        <div className={s.actions}>
          <Link href="/#pc-inquiry">
            Get a quote <ArrowRight size={17} />
          </Link>
          <a href="/contact">Contact Quanta</a>
        </div>
      </div>
    </section>
  );
}
