import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { Spending, UsageCosts, Week } from "../../../lib/usage.ts";
import { describeDate } from "../dates.ts";
import { describeCost } from "../describe-cost.ts";
import { describeNumber } from "../describe-number.ts";
import { CostsByWeek } from "./CostsByWeek.tsx";
import {
  describeCalls,
  describeHomeCost,
  describeSpending,
  hasUnknownPrice,
  nameFeature,
} from "./describe-spending.ts";
import { UsageSection } from "./UsageSection.tsx";
import { WeekBars } from "./WeekBars.tsx";
import type { WeekBar } from "./WeekBars.tsx";

type CostsProps = { costs: UsageCosts; weeks: Week[]; recordedSince: number | null };

export function Costs({ costs, weeks, recordedSince }: CostsProps): ReactNode {
  const { shown, leftOut } = costs;
  return (
    <UsageSection title="What costs the most">
      {shown.calls === 0 ? (
        <p>Claude wasn&apos;t asked anything in this period.</p>
      ) : (
        <KnownCosts costs={costs} weeks={weeks} recordedSince={recordedSince} />
      )}
      <p>
        Not shown here, because the accounts are left out: <strong>{describeCost(leftOut)}</strong>
      </p>
    </UsageSection>
  );
}

function KnownCosts({ costs, weeks, recordedSince }: CostsProps): ReactNode {
  const { shown, parts, homesRead } = costs;
  return (
    <>
      <p>
        All together: <strong>{describeSpending(shown)}</strong>
      </p>
      <p>
        A home on average: <strong>{describeHomeCost(costs)}</strong>
      </p>
      {homesRead > 0 && (
        <p className="usage-note">
          That&apos;s all dollars for reading plans
          {recordedSince !== null && ` since ${describeDate(recordedSince)}`}, divided by{" "}
          {homesRead === 1 ? "1 home" : `${describeNumber(homesRead)} homes`} that gave at least one floor, also from a
          saved answer. Searches, second looks, failures, further floors and plans read again are in the dollars, but
          none of them is another home. Only if a Fable was deleted since does each of its further floors count as one.
        </p>
      )}
      <CostsTable parts={parts} weeks={weeks} />
      {hasUnknownPrice(shown) && (
        <p className="usage-note">
          A dashed line under a week means that some of its calls have no known price. They may have cost something.
        </p>
      )}
      <CostsByWeek parts={parts} weeks={weeks} />
    </>
  );
}

function CostsTable({ parts, weeks }: { parts: UsageCosts["parts"]; weeks: Week[] }): ReactNode {
  const most = Math.max(...parts.flatMap(({ byWeek }) => byWeek.map(({ dollars }) => dollars)));
  return (
    <table className="desk-table usage-table">
      <thead>
        <tr>
          <th scope="col">What for</th>
          <th scope="col">Model</th>
          <th scope="col">Calls</th>
          <th scope="col">Cost</th>
          <th scope="col">Dollars by week</th>
        </tr>
      </thead>
      <tbody>
        {parts.map(({ feature, model, total, byWeek }) => (
          <tr key={`${feature} ${model}`}>
            <th scope="row">{nameFeature(feature)}</th>
            <td data-head="Model" className="usage-model">
              {model}
            </td>
            <td data-head="Calls">{describeCalls(total)}</td>
            <td data-head="Cost">{describeSpending(total)}</td>
            <td>
              <WeekBars bars={byWeek.map((spending, index) => toBar(itemAt(weeks, index), spending))} most={most} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function toBar(week: Week, spending: Spending): WeekBar {
  return {
    week,
    amount: spending.dollars,
    words: spending.calls === 0 ? "no calls" : describeSpending(spending),
    isUncertain: hasUnknownPrice(spending),
  };
}
