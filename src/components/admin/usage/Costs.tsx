import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { Spending, UsageCosts, Span } from "../../../lib/usage.ts";
import { describeDate, kindOfSpan } from "../dates.ts";
import { describeCost } from "../describe-cost.ts";
import { describeNumber } from "../describe-number.ts";
import { CostsOverTime } from "./CostsOverTime.tsx";
import {
  describeCalls,
  describeHomeCost,
  describeSpending,
  hasUnknownPrice,
  nameFeature,
} from "./describe-spending.ts";
import { TimeBars } from "./TimeBars.tsx";
import type { TimeBar } from "./TimeBars.tsx";
import { UsageSection } from "./UsageSection.tsx";

type CostsProps = { costs: UsageCosts; spans: Span[]; countedSince: number | null };

export function Costs({ costs, spans, countedSince }: CostsProps): ReactNode {
  const { shown, leftOut } = costs;
  return (
    <UsageSection title="What costs the most">
      {shown.calls === 0 ? (
        <p>Claude wasn&apos;t asked anything in this period.</p>
      ) : (
        <KnownCosts costs={costs} spans={spans} countedSince={countedSince} />
      )}
      <p>
        Not shown here, because the accounts are left out: <strong>{describeCost(leftOut)}</strong>
      </p>
    </UsageSection>
  );
}

function KnownCosts({ costs, spans, countedSince }: CostsProps): ReactNode {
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
          {countedSince !== null && ` since ${describeDate(countedSince)}`}, divided by{" "}
          {homesRead === 1 ? "1 home" : `${describeNumber(homesRead)} homes`} that gave at least one floor, also from a
          saved answer. Searches, second looks, failures, further floors and plans read again are in the dollars, but
          none of them is another home. Only if a Fable was deleted since does each of its further floors count as one.
        </p>
      )}
      <CostsTable parts={parts} spans={spans} />
      {hasUnknownPrice(shown) && (
        <p className="usage-note">
          A dashed line under a {kindOfSpan(itemAt(spans, 0))} means that some of its calls have no known price. They
          may have cost something.
        </p>
      )}
      <CostsOverTime parts={parts} spans={spans} />
    </>
  );
}

function CostsTable({ parts, spans }: { parts: UsageCosts["parts"]; spans: Span[] }): ReactNode {
  const most = Math.max(...parts.flatMap(({ bySpan }) => bySpan.map(({ dollars }) => dollars)));
  return (
    <table className="desk-table usage-table">
      <thead>
        <tr>
          <th scope="col">What for</th>
          <th scope="col">Model</th>
          <th scope="col">Calls</th>
          <th scope="col">Cost</th>
          <th scope="col">Dollars by {kindOfSpan(itemAt(spans, 0))}</th>
        </tr>
      </thead>
      <tbody>
        {parts.map(({ feature, model, total, bySpan }) => (
          <tr key={`${feature} ${model}`}>
            <th scope="row">{nameFeature(feature)}</th>
            <td data-head="Model" className="usage-model">
              {model}
            </td>
            <td data-head="Calls">{describeCalls(total)}</td>
            <td data-head="Cost">{describeSpending(total)}</td>
            <td>
              <TimeBars bars={bySpan.map((spending, index) => toBar(itemAt(spans, index), spending))} most={most} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function toBar(span: Span, spending: Spending): TimeBar {
  return {
    span,
    amount: spending.dollars,
    words: spending.calls === 0 ? "no calls" : describeSpending(spending),
    isUncertain: hasUnknownPrice(spending),
  };
}
