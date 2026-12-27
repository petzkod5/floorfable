import type { ReactNode } from "react";

import type { Span } from "../../../lib/usage.ts";
import { describeSpan, kindOfSpan } from "../dates.ts";

export type TimeBar = { span: Span; amount: number; words: string; isUncertain: boolean };

export function TimeBars({ bars, most }: { bars: TimeBar[]; most: number }): ReactNode {
  return (
    <div className="time-bars" role="img" aria-label={describeHighest(bars)}>
      {bars.map(({ span, amount, words, isUncertain }) => (
        <span
          key={span.from}
          title={`${describeSpan(span)}: ${words}`}
          data-some={amount > 0 || undefined}
          data-uncertain={isUncertain || undefined}
        >
          <span style={{ height: `${most > 0 ? (amount / most) * 100 : 0}%` }} />
        </span>
      ))}
    </div>
  );
}

function describeHighest(bars: TimeBar[]): string {
  const [highest] = bars.toSorted((one, other) => other.amount - one.amount);
  return highest && highest.amount > 0
    ? `Most in ${kindOfSpan(highest.span) === "week" ? "the week of " : ""}${describeSpan(highest.span)}: ${highest.words}`
    : "No bars to show";
}
