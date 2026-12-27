import { useCallback, useState } from "react";
import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { UsageQuestion, UsageReply } from "../../../lib/usage.ts";
import { loadUsage } from "../admin-api.ts";
import { ChangeLine } from "../ChangeLine.tsx";
import { describePeriod } from "../dates.ts";
import type { PageProps } from "../sections.ts";
import { TryAgain } from "../TryAgain.tsx";
import { useLoaded } from "../use-loaded.ts";
import { UsageChoices } from "./UsageChoices.tsx";
import { UsageNumbers } from "./UsageNumbers.tsx";

const FIRST_QUESTION: UsageQuestion = { period: "12-weeks", leavesOutAdmins: false };

export function Usage({ change }: PageProps): ReactNode {
  const [question, setQuestion] = useState(FIRST_QUESTION);
  const load = useCallback(async () => loadUsage(question), [question]);
  const { loaded, loadProblem, reload } = useLoaded(load, change.finished);
  const reply = loaded?.data ?? null;
  const isCurrent = reply?.period === question.period && reply.leavesOutAdmins === question.leavesOutAdmins;
  return (
    <main className="desk-main">
      <header className="desk-head">
        <h1>Usage</h1>
      </header>
      <UsageChoices
        question={question}
        found={describeFound(isCurrent ? reply : null, loadProblem !== null)}
        onChoose={setQuestion}
      />
      <ChangeLine note={change.note} />
      {loadProblem !== null && (
        <TryAgain problem={`The numbers couldn't be loaded. ${loadProblem}`} heir=".desk-done" onTry={reload} />
      )}
      {reply && <UsageNumbers reply={reply} isCurrent={isCurrent} />}
    </main>
  );
}

function describeFound(reply: UsageReply | null, hasFailed: boolean): string {
  if (hasFailed) {
    return "";
  }
  return reply ? describePeriod(itemAt(reply.spans, 0).from, itemAt(reply.spans, -1).to) : "Loading…";
}
