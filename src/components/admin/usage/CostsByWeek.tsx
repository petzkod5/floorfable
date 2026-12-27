import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { UsageCosts, Week } from "../../../lib/usage.ts";
import { describeWeek } from "../dates.ts";
import { describeCalls, describeSpending, nameFeature } from "./describe-spending.ts";

export function CostsByWeek({ parts, weeks }: { parts: UsageCosts["parts"]; weeks: Week[] }): ReactNode {
  const rows = parts
    .flatMap(({ feature, model, byWeek }) =>
      byWeek.map((spending, index) => ({ week: itemAt(weeks, index), feature, model, spending })),
    )
    .filter(({ spending }) => spending.calls > 0)
    .toSorted((one, other) => other.week.from - one.week.from);
  return (
    <details className="usage-weeks">
      <summary>Costs week by week</summary>
      <table className="desk-table usage-table">
        <thead>
          <tr>
            <th scope="col">Week</th>
            <th scope="col">What for</th>
            <th scope="col">Model</th>
            <th scope="col">Calls</th>
            <th scope="col">Cost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ week, feature, model, spending }) => (
            <tr key={`${week.from} ${feature} ${model}`}>
              <th scope="row">{describeWeek(week)}</th>
              <td data-head="What for">{nameFeature(feature)}</td>
              <td data-head="Model" className="usage-model">
                {model}
              </td>
              <td data-head="Calls">{describeCalls(spending)}</td>
              <td data-head="Cost">{describeSpending(spending)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
