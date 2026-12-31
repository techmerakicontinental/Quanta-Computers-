"use client";
import Link from "next/link";
import { createContext, useState } from "react";
import {
  ArrowUpRight,
  Gamepad2,
  Clapperboard,
  Cpu,
  Monitor,
} from "lucide-react";
import { purposes } from "@/lib/inquiry";
import styles from "@/app/home-paths.module.css";

type Plan = { purpose: string; amount: string };
export const PlanContext = createContext<{
  plan: Plan | null;
  apply: (p: Plan) => void;
}>({ plan: null, apply: () => {} });
export function PlanProvider({ children }: { children: React.ReactNode }) {
  const [plan, apply] = useState<Plan | null>(null);
  return (
    <PlanContext.Provider value={{ plan, apply }}>
      {children}
    </PlanContext.Provider>
  );
}
const uses = [
  {
    title: "Gaming",
    icon: Gamepad2,
    purpose: 0,
    copy: "Start with your monitor’s resolution and refresh rate. Leave room in the budget for a graphics card that suits your games.",
    part: "GPU",
    action: "Graphics cards",
  },
  {
    title: "Creative work",
    icon: Clapperboard,
    purpose: 1,
    copy: "Editing large projects? Check your software’s GPU requirements, then plan memory and fast storage for footage and cache files.",
    part: "Storage",
    action: "Storage",
  },
  {
    title: "Local AI",
    icon: Cpu,
    purpose: 4,
    copy: "Choose a model and context length first. Check its video memory requirements before picking a GPU and power supply.",
    part: "GPU",
    action: "Graphics cards",
  },
  {
    title: "Office",
    icon: Monitor,
    purpose: 3,
    copy: "Count the displays you need and check the system’s video outputs. For a quieter desk, consider a compact PC with integrated graphics.",
    part: "Monitor",
    action: "Monitors",
  },
];
export function BuildPaths({ prices }: { prices: number[] }) {
  const [index, setIndex] = useState(0),
    [cap, setCap] = useState(150000);
  const use = uses[index],
    count = prices.filter((price) => price <= cap).length;
  const format = (n: number) => "₹" + n.toLocaleString("en-IN");
  return (
    <section className={styles.paths} aria-labelledby="path-title" id="plan">
      <div className="shell">
        <header>
          <h2 id="path-title">
            Your PC. <span>Your priorities.</span>
          </h2>
          <p>
            Choose your main use for hardware advice. Set a budget for the tower
            to see how many ready-made systems fit.
          </p>
        </header>
        <div className={styles.planner}>
          <div>
            <small>01 / Main use</small>
            <div className={styles.choices}>
              {uses.map(({ title, icon: Icon }, i) => (
                <button
                  key={title}
                  aria-pressed={i === index}
                  onClick={() => setIndex(i)}
                >
                  <Icon size={18} />
                  {title}
                </button>
              ))}
            </div>
            <div aria-live="polite">
              <p>{use.copy}</p>
              <Link className={styles.part} href={"/shop?category=" + use.part}>
                {use.action} <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
          <div>
            <label htmlFor="pc-budget">
              <small>02 / Tower budget</small>
              <output>{format(cap)}</output>
            </label>
            <input
              id="pc-budget"
              type="range"
              min="25000"
              max="500000"
              step="5000"
              value={cap}
              aria-valuetext={format(cap)}
              onChange={(e) => setCap(Number(e.target.value))}
              style={{
                backgroundImage:
                  "linear-gradient(90deg,#2677ff " +
                  (cap - 25000) / 4750 +
                  "%,#314258 0)",
              }}
            />
            <div className={styles.ends}>
              <span>₹25,000</span>
              <span>₹5,00,000</span>
            </div>
            <p aria-live="polite">
              {count
                ? count +
                  " in-stock " +
                  (count === 1 ? "system" : "systems") +
                  " within budget."
                : "No in-stock systems in this range."}{" "}
              Price matches only. Check the specs for your workload.
            </p>
          </div>
        </div>
        <PlanContext.Consumer>
          {({ apply }) => (
            <div className={styles.options}>
              {[
                [
                  "Prebuilt PCs",
                  "poster",
                  "Compare prices and parts across available systems.",
                  count ? "View budget matches" : "Browse all PCs",
                  count
                    ? "/custom-pcs?max=" + cap + "#studio-specs"
                    : "/custom-pcs",
                ],
                [
                  "Build Lab",
                  "2527",
                  "Choose each part and track your remaining " +
                    format(cap) +
                    " budget.",
                  "Build your PC",
                  "/pc-builder?budget=" + cap,
                ],
                [
                  "Personal advice",
                  "2530",
                  "Get a parts list for " +
                    use.title.toLowerCase() +
                    " within " +
                    format(cap) +
                    ".",
                  "Prepare my quote",
                  "#pc-inquiry",
                ],
              ].map(([title, image, copy, action, url], i) => (
                <Link
                  key={title}
                  href={url}
                  onClick={() => {
                    if (i === 2)
                      apply({
                        purpose: purposes[use.purpose],
                        amount: String(cap),
                      });
                  }}
                >
                  <img
                    src={"/afterglow/" + image + ".webp"}
                    alt=""
                    loading="lazy"
                  />
                  <small>0{i + 1} / QUANTA</small>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                  <strong>
                    {action}
                    <ArrowUpRight size={18} />
                  </strong>
                </Link>
              ))}
            </div>
          )}
        </PlanContext.Consumer>
      </div>
    </section>
  );
}
