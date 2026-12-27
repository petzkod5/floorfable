import { useId, useState } from "react";
import type { ReactNode } from "react";

import { USUAL_CURRENCY } from "../../../lib/design/design.ts";
import { budgetSchema, CURRENCIES } from "../../../lib/design/taste.ts";
import type { PageProps } from "./page-props.ts";

const HELP = "Leave it empty for no limit. Only products with a price in this currency are used.";

export function BudgetPage({ taste: { budget }, change }: PageProps): ReactNode {
  const [amount, setAmount] = useState(budget ? String(budget.amount) : "");
  const [currency, setCurrency] = useState<string>(budget?.currency ?? USUAL_CURRENCY);
  const [problem, setProblem] = useState<string | null>(null);
  const helpId = useId();

  function take(typed: string, chosen: string): void {
    setAmount(typed);
    setCurrency(chosen);
    if (typed.trim() === "") {
      setProblem(null);
      change({ budget: null });
      return;
    }
    const read = budgetSchema.safeParse({ amount: Number(typed.replaceAll(",", "")), currency: chosen });
    setProblem(read.success ? null : (read.error.issues[0]?.message ?? null));
    if (read.success) {
      change({ budget: read.data });
    }
  }

  return (
    <>
      <div className="design-budget">
        <label className="design-field">
          For the whole design
          <input
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            aria-invalid={problem !== null}
            aria-describedby={helpId}
            onChange={({ target }) => take(target.value, currency)}
          />
        </label>
        <label className="design-field">
          Currency
          <select value={currency} onChange={({ target }) => take(amount, target.value)}>
            {CURRENCIES.map((one) => (
              <option key={one}>{one}</option>
            ))}
          </select>
        </label>
      </div>
      <p id={helpId} className="setting-note" role="status">
        {problem ?? HELP}
      </p>
    </>
  );
}
