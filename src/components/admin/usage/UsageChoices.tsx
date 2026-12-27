import type { ReactNode } from "react";

import type { UsagePeriod, UsageQuestion } from "../../../lib/usage.ts";

const PERIODS: { period: UsagePeriod; label: string }[] = [
  { period: "4-weeks", label: "4 weeks" },
  { period: "12-weeks", label: "12 weeks" },
  { period: "52-weeks", label: "52 weeks" },
  { period: "this-month", label: "This month" },
  { period: "last-month", label: "Last month" },
  { period: "all", label: "From the start" },
];

type UsageChoicesProps = { question: UsageQuestion; found: string; onChoose: (question: UsageQuestion) => void };

export function UsageChoices({ question, found, onChoose }: UsageChoicesProps): ReactNode {
  const { leavesOutAdmins } = question;
  return (
    <>
      <div className="desk-filters" role="group" aria-label="Period">
        {PERIODS.map(({ period, label }) => (
          <button
            key={period}
            type="button"
            aria-pressed={period === question.period}
            onClick={() => onChoose({ ...question, period })}
          >
            {label}
          </button>
        ))}
        <p role="status">{found}</p>
      </div>
      <div className="usage-left-out">
        <button
          type="button"
          role="switch"
          className="desk-switch"
          aria-checked={leavesOutAdmins}
          onClick={() => onChoose({ ...question, leavesOutAdmins: !leavesOutAdmins })}
        >
          Leave out admins
        </button>
        <p>Accounts that a super admin marked in People are always left out.</p>
      </div>
    </>
  );
}
