"use client";

import { ProductVisual } from "./product-visual";
import { BudgetMeter } from "./budget-meter";
import { useState } from "react";
import { saveBuild } from "@/app/account/saved-builds/actions";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Cpu,
  CircuitBoard,
  MemoryStick,
  HardDrive,
  Fan,
  Monitor,
  Zap,
  Box,
  Check,
  ShoppingBag,
  ShieldCheck,
} from "lucide-react";
import { compatibility, money, type Product } from "@/lib/catalog";
import { useCart } from "@/store/cart";
import "./builder.css";
import { CabinetPhotos, CabinetPicker } from "./cabinet-picker";
import { CaseViewer } from "./case-viewer";

const slots = [
  { id: "CPU", label: "Processor", icon: Cpu },
  { id: "Motherboard", label: "Motherboard", icon: CircuitBoard },
  { id: "GPU", label: "Graphics card", icon: Monitor },
  { id: "RAM", label: "Memory", icon: MemoryStick },
  { id: "Storage", label: "Storage", icon: HardDrive },
  { id: "PSU", label: "Power supply", icon: Zap },
  { id: "Case", label: "Cabinet", icon: Box },
  { id: "Cooler", label: "Cooling", icon: Fan },
  { id: "Fans", label: "Case fans", icon: Fan },
  { id: "OS", label: "Operating system", icon: Monitor },
] as const;
type Slot = (typeof slots)[number]["id"];
const required: Slot[] = [
  "CPU",
  "Motherboard",
  "GPU",
  "RAM",
  "Storage",
  "PSU",
  "Case",
  "Cooler",
];

export function CinematicBuilder({
  products,
  budget = "",
  initialIds = [],
  buildId,
  initialName = "My Quanta build",
}: {
  products: Product[];
  budget?: string;
  initialIds?: string[];
  buildId?: string;
  initialName?: string;
}) {
  const [rotateCase, setRotateCase] = useState(true);
  const [active, setActive] = useState<Slot>("CPU");
  const [chosen, setChosen] = useState<Partial<Record<Slot, Product>>>(
    Object.fromEntries(
      products
        .filter((p) => initialIds.includes(p.id))
        .map((p) => [p.category, p]),
    ),
  );
  const [buildName, setBuildName] = useState(initialName);
  const [savedId, setSavedId] = useState(buildId);
  const [saving, setSaving] = useState(false);

  const [notice, setNotice] = useState("");
  const add = useCart((s) => s.add);
  const selected = Object.values(chosen);
  const report = compatibility(selected);
  const total = selected.reduce((sum, p) => sum + p.price, 0);
  const slot = slots.find((s) => s.id === active)!;
  const [platform, setPlatform] = useState("");
  const [terms, setTerms] = useState<Partial<Record<Slot, string>>>({});
  const term = terms[active] ?? "";
  const options = products.filter(
    (p) =>
      (p.name + " " + p.brand + " " + p.specs.join(" "))
        .toLowerCase()
        .includes(term.trim().toLowerCase()) &&
      p.category === active &&
      (active !== "CPU" || !platform || p.brand.toUpperCase() === platform),
  );
  const missing = required.filter((s) => !chosen[s]);
  const blocked =
    missing.length > 0 ||
    report.checks.some((c) => c.state === "warn") ||
    selected.some((p) => p.stock < 1);
  function select(p: Product) {
    setRotateCase(true);
    setChosen((c) => ({ ...c, [active]: p }));
    setNotice(`${p.name} selected`);
  }
  return (
    <section className="configurator" aria-label="Custom PC configurator">
      <header className="rig-header">
        <Link href="/shop" className="rig-back" aria-label="Back to shop">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <span className="rig-kicker">QUANTA COMPUTURES / CUSTOM SERIES</span>
          <h1>
            QUANTA <strong>ONE</strong>
            <span> / YOUR BUILD</span>
          </h1>
        </div>
        <div className="rig-checkout">
          <div>
            <small>CONFIGURATION TOTAL</small>
            <strong>{money(total)}</strong>
          </div>
          <button
            disabled={blocked}
            onClick={() => {
              selected.forEach(add);
              setNotice("Your components have been added to the cart.");
            }}
          >
            <ShoppingBag size={14} /> Add build to cart
          </button>
        </div>
      </header>
      <div className="rig-workspace">
        <nav className="rig-navigation" aria-label="Component categories">
          {slots.map(({ id, label, icon: Icon }, i) => (
            <button
              key={id}
              aria-pressed={active === id}
              className={active === id ? "active" : ""}
              onClick={() => {
                setRotateCase(true);
                setActive(id);
              }}
            >
              <span className="rig-nav-icon">
                {chosen[id] ? <Check size={15} /> : <Icon size={15} />}
              </span>
              <span>{label}</span>
              <small>{String(i + 1).padStart(2, "0")}</small>
            </button>
          ))}
        </nav>
        {active === "Case" && chosen.Case?.gallery?.length && !rotateCase ? (
          <CabinetPhotos
            key={chosen.Case.id}
            item={chosen.Case}
            onRotate={() => setRotateCase(true)}
          />
        ) : (
          <CaseViewer
            onPick={(key) => {
              const slot = slots.find((s) => s.id === key);
              if (slot) {
                setActive(slot.id);
                document
                  .querySelector(".rig-picker")
                  ?.scrollIntoView({ block: "nearest" });
              }
            }}
            parts={chosen}
            active={active}
          />
        )}
        <aside className="rig-inspector">
          <span className="rig-kicker">BUILD INTELLIGENCE</span>
          <h2>Your configuration</h2>
          <div className="rig-progress">
            <span
              style={{
                width: `${(required.filter((s) => chosen[s]).length / required.length) * 100}%`,
              }}
            />
          </div>
          <p className="rig-muted">
            {required.filter((s) => chosen[s]).length} / {required.length}{" "}
            essential components selected
          </p>
          <div className="rig-power">
            <Zap size={19} />
            <div>
              <strong>
                {chosen.CPU && chosen.GPU && report.watts !== null
                  ? `${report.watts} W`
                  : "— W"}
              </strong>
              <small>CPU + GPU estimated draw</small>
            </div>
          </div>
          <p className="rig-muted">
            {chosen.CPU && chosen.GPU && report.recommended
              ? `Baseline PSU recommendation: ${report.recommended} W+. Allow for other components and peak loads.`
              : "Select a processor and graphics card for a power estimate."}
          </p>
          <div className="rig-selected">
            {slots.map((s) => (
              <div key={s.id}>
                <span>{s.label}</span>
                <button onClick={() => setActive(s.id)}>
                  {chosen[s.id]?.name ?? "Select component"}
                  <ArrowRight size={11} />
                </button>
              </div>
            ))}
          </div>
          <details className="rig-compatibility">
            <summary>
              <ShieldCheck size={15} /> Compatibility ({report.checks.length})
            </summary>
            {report.checks.length ? (
              report.checks.map((c) => (
                <p key={c.name} data-state={c.state}>
                  <b>{c.name}</b>
                  <br />
                  {c.detail}
                </p>
              ))
            ) : (
              <p>Select components to run compatibility checks.</p>
            )}
          </details>
          <label className="rig-muted">
            Build name
            <input
              value={buildName}
              onChange={(e) => setBuildName(e.target.value)}
              maxLength={100}
              style={{ width: "100%", padding: 8, marginTop: 8 }}
            />
          </label>
          <button
            disabled={saving || !selected.length}
            style={{ marginTop: 10, padding: 8 }}
            onClick={async () => {
              setSaving(true);
              try {
                const r = await saveBuild({
                  id: savedId,
                  name: buildName,
                  ids: selected.map((p) => p.id),
                });
                setNotice(r.error ?? r.success ?? "Saved");
                if (r.id) setSavedId(r.id);
              } catch {
                setNotice("Unable to save build.");
              } finally {
                setSaving(false);
              }
            }}
          >
            {saving ? "Saving…" : "Save configuration"}
          </button>
          <Link className="rig-cart-link" href="/cart">
            View shopping cart <ArrowRight size={13} />
          </Link>
        </aside>
      </div>
      <div className="rig-picker">
        <BudgetMeter initial={budget} total={total} />
        <div className="rig-picker-intro">
          <span className="rig-kicker">
            {String(slots.findIndex((s) => s.id === active) + 1).padStart(
              2,
              "0",
            )}{" "}
            / CONFIGURE YOUR SYSTEM
          </span>
          <h2>{slot.label}</h2>
          <p>
            {active === "Case"
              ? "Select a cabinet to update your 3D build. View photos to check the actual finish."
              : chosen[active]?.specs.join(" · ") ||
                `Find the ${slot.label.toLowerCase()} for your next build. Select a component to compare its specifications and update your total.`}
          </p>
          {chosen[active] && (
            <button
              onClick={() => {
                setChosen((c) => {
                  const next = { ...c };
                  delete next[active];
                  return next;
                });
                setNotice("Component removed.");
              }}
            >
              Remove selection
            </button>
          )}
        </div>
        <input
          className="qcSearch"
          type="search"
          aria-label="Search components"
          value={term}
          onChange={(e) => setTerms({ ...terms, [active]: e.target.value })}
          placeholder={
            "Search " + slot.label.toLowerCase() + " by model or brand"
          }
        />
        {active === "CPU" && (
          <div className="platforms">
            {["AMD", "INTEL"].map((brand) => (
              <button
                key={brand}
                aria-pressed={platform === brand}
                onClick={() => setPlatform(platform === brand ? "" : brand)}
              >
                {brand}
              </button>
            ))}
          </div>
        )}
        {active === "Case" ? (
          <>
            {rotateCase && !!chosen.Case?.gallery?.length && (
              <button
                className="return-photo"
                onClick={() => setRotateCase(false)}
              >
                View cabinet photos
              </button>
            )}
            <CabinetPicker
              items={options}
              selected={chosen.Case}
              onSelect={select}
            />
          </>
        ) : (
          <div
            className="rig-options"
            role="group"
            aria-label={`${slot.label} options`}
          >
            {options.length ? (
              options.map((p) => (
                <button
                  key={p.id}
                  disabled={p.stock < 1}
                  aria-pressed={chosen[active]?.id === p.id}
                  className={`rig-option ${chosen[active]?.id === p.id ? "selected" : ""}`}
                  onClick={() => select(p)}
                >
                  <span className="rig-option-top">
                    <slot.icon size={25} />
                    {chosen[active]?.id === p.id ? (
                      <Check size={15} />
                    ) : (
                      <span>
                        {p.sample
                          ? "SAMPLE"
                          : p.stock > 0
                            ? "AVAILABLE"
                            : "UNAVAILABLE"}
                      </span>
                    )}
                  </span>
                  {!p.sample && p.image && <ProductVisual product={p} />}
                  <small>{p.brand}</small>
                  <strong>{p.name}</strong>
                  <p>{p.specs.slice(0, 2).join(" · ")}</p>
                  <b>{money(p.price)}</b>
                </button>
              ))
            ) : (
              <p className="rig-muted">
                {term
                  ? "No matches. Try another model or clear the search."
                  : "No components available in this category yet."}
              </p>
            )}
          </div>
        )}
      </div>
      <footer className="rig-bottom">
        <span role="status" aria-live="polite">
          {notice || "Select a component to begin your build."}
        </span>
        <span>
          {missing.length
            ? `Still needed: ${missing.join(", ")}`
            : report.checks.some((c) => c.state === "warn")
              ? "Resolve compatibility warnings before adding to cart."
              : "Review compatibility details before checkout."}
        </span>
      </footer>
    </section>
  );
}
