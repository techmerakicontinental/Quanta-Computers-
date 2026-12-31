"use client";
import { PlanContext } from "./build-paths";
import { useState, useRef, useEffect, useContext } from "react";
import {
  ArrowRight,
  Gamepad2,
  Clapperboard,
  Code2,
  ChartCandlestick,
  BrainCircuit,
  Server,
  MessagesSquare,
  Bookmark,
} from "lucide-react";
import { inquiryEmail, budgets, purposes, timings } from "@/lib/inquiry";
import { mobile } from "@/lib/registration";
import { sendInquiry } from "@/app/inquiry";
import "./inquiry.css";

const icons = [
  Gamepad2,
  Clapperboard,
  Code2,
  ChartCandlestick,
  BrainCircuit,
  Server,
];
export function InquiryFlow({
  name = "",
  phone = "",
  email = "",
}: {
  email?: string;
  name?: string;
  phone?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [purpose, setPurpose] = useState("");
  const [sent, setSent] = useState(false);
  const [budget, setBudget] = useState("");
  const [amount, setAmount] = useState("");
  const [timing, setTiming] = useState("");
  const [contact, setContact] = useState(name);
  const [address, setAddress] = useState(email);
  const [number, setNumber] = useState(phone);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const { plan } = useContext(PlanContext);
  useEffect(() => {
    if (plan) {
      setPurpose(plan.purpose);
      setBudget(budgets[4]);
      setAmount(plan.amount);
      setError("");
    }
  }, [plan]);
  function confirmInquiry() {
    setError("");
    setSent(true);
    panel.current?.scrollIntoView({ block: "center" });
    panel.current?.focus();
  }

  async function submit() {
    if (!purpose) return setError("Select a use for your PC.");
    if (!budget) return setError("Please choose a budget to continue.");
    if (budget === budgets[4] && !/^[1-9]\d{0,8}$/.test(amount))
      return setError(
        "Enter a positive budget in whole rupees, up to 9 digits.",
      );

    if (!timing) return setError("Choose when you plan to buy.");
    if (!/\p{L}/u.test(contact)) return setError("Enter your name.");
    if (!inquiryEmail.safeParse(address).success)
      return setError("Enter a valid email address.");
    if (!mobile.safeParse(number).success)
      return setError("Enter a valid 10-digit Indian mobile number.");
    setBusy(true);
    try {
      const message = await sendInquiry({
        purpose,
        budget,
        amount,
        timing,
        name: contact,
        email: address,
        phone: number,
      });
      if (message) setError(message);
      else confirmInquiry();
    } catch {
      setError("Connection interrupted. Please check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="pc-inquiry" className="qcBrief">
      <div className="shell">
        <div>
          <small>QUANTA / CUSTOM QUOTE</small>
          <h2>
            Your PC.
            <br />
            <span>Your specs.</span>
          </h2>
          <p>
            Tell us how you’ll use your PC and what you’d like to spend. We’ll
            get in touch to discuss the parts and your timeline.
          </p>
          <a href="/contact">
            <MessagesSquare size={19} /> Talk to Quanta <ArrowRight size={16} />
          </a>
          <a href="/account/saved-builds">
            <Bookmark size={19} /> View saved builds <ArrowRight size={16} />
          </a>
        </div>
        <div ref={panel} tabIndex={-1} className="qcSheet">
          {sent ? (
            <div role="status">
              <h3>Inquiry received</h3>
              <p>
                We saved your request for {purpose}. Our team can now contact
                you about your build.
              </p>
              <a href="/shop">Browse hardware →</a>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
              onChange={() => setError("")}
            >
              <h3>Get a custom PC quote</h3>
              <fieldset disabled={busy}>
                <legend>01 / Primary use</legend>
                <div>
                  {purposes.map((label, i) => {
                    const PurposeIcon = icons[i];
                    return (
                      <label key={label}>
                        <PurposeIcon size={21} aria-hidden="true" />
                        <input
                          type="radio"
                          name="purpose"
                          checked={purpose === label}
                          onChange={() => setPurpose(label)}
                        />
                        <span>{label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <fieldset disabled={busy}>
                <legend>02 / Budget</legend>
                <div>
                  {budgets.map((b) => (
                    <label key={b}>
                      <input
                        type="radio"
                        name="budget"
                        checked={budget === b}
                        onChange={() => setBudget(b)}
                      />
                      {b}
                    </label>
                  ))}
                </div>
              </fieldset>
              {budget === budgets[4] && (
                <label>
                  Custom budget (₹)
                  <input
                    disabled={busy}
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="75000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </label>
              )}
              <div className="contactTitle">03 / Contact &amp; timeline</div>
              <label>
                Buying timeline
                <select
                  disabled={busy}
                  value={timing}
                  onChange={(e) => setTiming(e.target.value)}
                >
                  <option value="">Select a timeframe</option>
                  {timings.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Name
                <input
                  disabled={busy}
                  autoComplete="name"
                  maxLength={100}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </label>
              <label>
                Email
                <input
                  disabled={busy}
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </label>
              <label>
                Mobile number
                <input
                  disabled={busy}
                  type="tel"
                  autoComplete="tel"
                  maxLength={20}
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                />
              </label>
              {error && <p role="alert">{error}</p>}
              <button disabled={busy}>
                {busy ? "Sending…" : "Request my quote"}{" "}
                <ArrowRight size={18} />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
