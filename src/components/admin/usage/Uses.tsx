import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { UseCount, Span } from "../../../lib/usage.ts";
import { describeDate, kindOfSpan } from "../dates.ts";
import { describeNumber } from "../describe-number.ts";
import { describeAmount, describePeople, USE_WORDS } from "./describe-use.ts";
import { TimeBars } from "./TimeBars.tsx";
import { UsageSection } from "./UsageSection.tsx";
import { UsesOverTime } from "./UsesOverTime.tsx";

type UsesProps = { uses: UseCount[]; spans: Span[]; completeSince: number | null };

export function Uses({ uses, spans, completeSince }: UsesProps): ReactNode {
  return (
    <UsageSection title="What people use">
      {uses.every(({ total }) => total.times === 0) ? (
        <p>Nothing was recorded in this period.</p>
      ) : (
        <KnownUses uses={uses} spans={spans} completeSince={completeSince} />
      )}
    </UsageSection>
  );
}

function KnownUses({ uses, spans, completeSince }: UsesProps): ReactNode {
  return (
    <>
      <table className="desk-table usage-table">
        <thead>
          <tr>
            <th scope="col">What</th>
            <th scope="col">How often</th>
            <th scope="col">People</th>
            <th scope="col">How often by {kindOfSpan(itemAt(spans, 0))}</th>
          </tr>
        </thead>
        <tbody>
          {uses.map((use) => (
            <UseRow key={use.name} use={use} spans={spans} />
          ))}
        </tbody>
      </table>
      <p className="usage-note">
        Each row of bars has its own scale. What deleted accounts did is counted, but not how many people they were.
      </p>
      {completeSince !== null && (
        <p className="usage-note">
          Before {describeDate(completeSince)}, only counts are left, without the number of people. Marking somebody now
          doesn&apos;t change them.
        </p>
      )}
      <UsesOverTime uses={uses} spans={spans} />
    </>
  );
}

function UseRow({ use: { name, total, bySpan }, spans }: { use: UseCount; spans: Span[] }): ReactNode {
  const words = USE_WORDS[name];
  const bars = bySpan.map((amount, index) => ({
    span: itemAt(spans, index),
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
      <td data-head="People">{describePeople(total.people)}</td>
      <td>
        <TimeBars bars={bars} most={Math.max(...bars.map(({ amount }) => amount))} />
      </td>
    </tr>
  );
}
