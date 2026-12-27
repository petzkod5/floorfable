import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { UseCount, Week } from "../../../lib/usage.ts";
import { describeNumber } from "../describe-number.ts";
import { describeAmount, USE_WORDS } from "./describe-use.ts";
import { UsageSection } from "./UsageSection.tsx";
import { UsesByWeek } from "./UsesByWeek.tsx";
import { WeekBars } from "./WeekBars.tsx";

type UsesProps = { uses: UseCount[]; weeks: Week[] };

export function Uses({ uses, weeks }: UsesProps): ReactNode {
  return (
    <UsageSection title="What people use">
      {uses.every(({ total }) => total.times === 0) ? (
        <p>Nothing was recorded in this period.</p>
      ) : (
        <KnownUses uses={uses} weeks={weeks} />
      )}
    </UsageSection>
  );
}

function KnownUses({ uses, weeks }: UsesProps): ReactNode {
  return (
    <>
      <table className="desk-table usage-table">
        <thead>
          <tr>
            <th scope="col">What</th>
            <th scope="col">How often</th>
            <th scope="col">People</th>
            <th scope="col">How often by week</th>
          </tr>
        </thead>
        <tbody>
          {uses.map((use) => (
            <UseRow key={use.name} use={use} weeks={weeks} />
          ))}
        </tbody>
      </table>
      <p className="usage-note">
        Each row of bars has its own scale. What deleted accounts did is counted, but not how many people they were.
      </p>
      <UsesByWeek uses={uses} weeks={weeks} />
    </>
  );
}

function UseRow({ use: { name, total, byWeek }, weeks }: { use: UseCount; weeks: Week[] }): ReactNode {
  const words = USE_WORDS[name];
  const bars = byWeek.map((amount, index) => ({
    week: itemAt(weeks, index),
    amount: amount.times,
    words: describeAmount(amount),
    isUncertain: false,
  }));
  return (
    <tr>
      <th scope="row">
        {words.name}
        <small>{words.counts}</small>
      </th>
      <td data-head="How often">{describeNumber(total.times)}</td>
      <td data-head="People">{describeNumber(total.people)}</td>
      <td>
        <WeekBars bars={bars} most={Math.max(...bars.map(({ amount }) => amount))} />
      </td>
    </tr>
  );
}
