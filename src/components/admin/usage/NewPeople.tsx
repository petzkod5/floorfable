import type { ReactNode } from "react";

import type { Newcomers } from "../../../lib/usage.ts";
import { STEPS } from "./describe-use.ts";
import { ShareTable } from "./ShareTable.tsx";
import { UsageSection } from "./UsageSection.tsx";

export function NewPeople({ newcomers }: { newcomers: Newcomers }): ReactNode {
  return (
    <UsageSection title="Where new people stop">
      {newcomers.joined === 0 ? (
        <p>There are no new accounts to count in this period.</p>
      ) : (
        <>
          <p className="usage-note">
            The accounts that joined in this period and still exist, and how many of them got this far until today.
          </p>
          <ShareTable
            heads={["How far", "Accounts"]}
            rows={STEPS.map(({ step, name }) => ({ name, amount: newcomers[step] }))}
            whole={newcomers.joined}
          />
          <p className="usage-note">
            Only adding a floor isn&apos;t an edit, and edits of a Fable that was deleted since aren&apos;t counted.
            Whoever edited for the first time this week can&apos;t have come back in a later one yet.
          </p>
        </>
      )}
    </UsageSection>
  );
}
