"use client";
import { useState } from "react";
import { money } from "@/lib/catalog";
import { Wallet } from "lucide-react";
export function BudgetMeter({
  total,
  initial,
}: {
  total: number;
  initial: string;
}) {
  const [value, setValue] = useState(initial);
  const cap = Number(value),
    over = total > cap;
  return (
    <div className="budgetMeter" data-over={cap > 0 && over}>
      <label>
        <Wallet size={18} />
        Budget (₹)
        <input
          aria-label="Build budget in rupees"
          placeholder="Set a limit"
          inputMode="numeric"
          maxLength={9}
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
        />
      </label>
      {cap > 0 && (
        <>
          <progress
            value={Math.min(total, cap)}
            max={cap}
            aria-label="Budget used"
          />
          <output aria-live="polite">
            {money(Math.abs(cap - total))} {over ? "over budget" : "remaining"}
          </output>
        </>
      )}
    </div>
  );
}
