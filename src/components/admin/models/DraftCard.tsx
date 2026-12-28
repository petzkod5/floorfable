import { useId, useState } from "react";
import type { ReactNode } from "react";

import { DraftViews } from "./DraftViews.tsx";
import { KeyHint } from "./KeyHint.tsx";
import type { ModelDrawer } from "./model-drawer.ts";
import type { LetteredDraft } from "./use-review-actions.ts";

type DraftCardProps = { lettered: LetteredDraft; drawer: ModelDrawer; onSeen: (draftId: string) => void };

export function DraftCard({ lettered, drawer, onSeen }: DraftCardProps): ReactNode {
  const titleId = useId();
  const [tries, setTries] = useState(0);
  const { letter, draft, quarterTurns, isSeen } = lettered;
  const { generator, version, problems, hasFiles } = draft;
  return (
    <section className="model-draft" aria-labelledby={titleId}>
      <header>
        <h3 id={titleId}>{letter}</h3>
        <p>
          {generator} <span>{version}</span>
        </p>
        {isSeen && <TurnButton lettered={lettered} />}
      </header>
      {hasFiles ? (
        <DraftViews
          key={tries}
          lettered={lettered}
          drawer={drawer}
          onSeen={onSeen}
          onTryAgain={() => setTries(tries + 1)}
        />
      ) : (
        <p className="model-missing">There is no model to look at.</p>
      )}
      <p className="sr-only" role="status">
        {quarterTurns > 0 && `${letter} is turned by ${quarterTurns * 90} degrees.`}
      </p>
      {problems.length > 0 && (
        <ul className="model-problems desk-problem" aria-label={`Warnings about ${letter}`}>
          {[...new Set(problems)].map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TurnButton({ lettered: { letter, onTurn } }: { lettered: LetteredDraft }): ReactNode {
  return (
    <button type="button" className="quiet" onClick={onTurn}>
      <span>
        Turn it<span className="sr-only"> ({letter}) by a quarter</span> <KeyHint>⇧{letter}</KeyHint>
      </span>
    </button>
  );
}
