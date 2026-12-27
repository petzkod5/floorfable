import type { ReactNode } from "react";

import type { Week } from "../../../lib/usage.ts";
import { describeWeek } from "../dates.ts";

export type WeekBar = { week: Week; amount: number; words: string; isUncertain: boolean };

export function WeekBars({ bars, most }: { bars: WeekBar[]; most: number }): ReactNode {
  return (
    <div className="week-bars" role="img" aria-label={describeHighest(bars)}>
      {bars.map(({ week, amount, words, isUncertain }) => (
        <span
          key={week.from}
          title={`${describeWeek(week)}: ${words}`}
          data-some={amount > 0 || undefined}
          data-uncertain={isUncertain || undefined}
        >
          <span style={{ height: `${most > 0 ? (amount / most) * 100 : 0}%` }} />
        </span>
      ))}
    </div>
  );
}

function describeHighest(bars: WeekBar[]): string {
  const [highest] = bars.toSorted((one, other) => other.amount - one.amount);
  return highest && highest.amount > 0
    ? `Most in the week of ${describeWeek(highest.week)}: ${highest.words}`
    : "No bars to show";
}
