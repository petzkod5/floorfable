import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { UseCount, Week } from "../../../lib/usage.ts";
import { describeWeek } from "../dates.ts";
import { describeNumber } from "../describe-number.ts";
import { USE_WORDS } from "./describe-use.ts";

export function UsesByWeek({ uses, weeks }: { uses: UseCount[]; weeks: Week[] }): ReactNode {
  const rows = uses
    .flatMap(({ name, byWeek }) => byWeek.map((amount, index) => ({ week: itemAt(weeks, index), name, amount })))
    .filter(({ amount }) => amount.times > 0)
    .toSorted((one, other) => other.week.from - one.week.from);
  return (
    <details className="usage-weeks">
      <summary>Use week by week</summary>
      <table className="desk-table usage-table">
        <thead>
          <tr>
            <th scope="col">Week</th>
            <th scope="col">What</th>
            <th scope="col">How often</th>
            <th scope="col">People</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ week, name, amount }) => (
            <tr key={`${week.from} ${name}`}>
              <th scope="row">{describeWeek(week)}</th>
              <td data-head="What">{USE_WORDS[name].name}</td>
              <td data-head="How often">{describeNumber(amount.times)}</td>
              <td data-head="People">{describeNumber(amount.people)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
