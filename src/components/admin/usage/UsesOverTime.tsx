import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { UseCount, Span } from "../../../lib/usage.ts";
import { describeSpan, kindOfSpan } from "../dates.ts";
import { describeNumber } from "../describe-number.ts";
import { describePeople, USE_WORDS } from "./describe-use.ts";

export function UsesOverTime({ uses, spans }: { uses: UseCount[]; spans: Span[] }): ReactNode {
  const kind = kindOfSpan(itemAt(spans, 0));
  const rows = uses
    .flatMap(({ name, bySpan }) => bySpan.map((amount, index) => ({ span: itemAt(spans, index), name, amount })))
    .filter(({ amount }) => amount.times > 0)
    .toSorted((one, other) => other.span.from - one.span.from);
  return (
    <details className="usage-over-time">
      <summary>
        Use {kind} by {kind}
      </summary>
      <table className="desk-table usage-table">
        <thead>
          <tr>
            <th scope="col">When</th>
            <th scope="col">What</th>
            <th scope="col">How often</th>
            <th scope="col">People</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ span, name, amount }) => (
            <tr key={`${span.from} ${name}`}>
              <th scope="row">{describeSpan(span)}</th>
              <td data-head="What">{USE_WORDS[name].name}</td>
              <td data-head="How often">{describeNumber(amount.times)}</td>
              <td data-head="People">{describePeople(amount.people)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
