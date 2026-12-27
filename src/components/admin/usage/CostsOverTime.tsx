import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { UsageCosts, Span } from "../../../lib/usage.ts";
import { describeSpan } from "../dates.ts";
import { describeCalls, describeSpending, nameFeature } from "./describe-spending.ts";

export function CostsOverTime({ parts, spans }: { parts: UsageCosts["parts"]; spans: Span[] }): ReactNode {
  const rows = parts
    .flatMap(({ feature, model, bySpan }) =>
      bySpan.map((spending, index) => ({ span: itemAt(spans, index), feature, model, spending })),
    )
    .filter(({ spending }) => spending.calls > 0)
    .toSorted((one, other) => other.span.from - one.span.from);
  return (
    <details className="usage-over-time">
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
          {rows.map(({ span, feature, model, spending }) => (
            <tr key={`${span.from} ${feature} ${model}`}>
              <th scope="row">{describeSpan(span)}</th>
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
