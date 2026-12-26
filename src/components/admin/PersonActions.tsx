import { useState } from "react";
import type { ReactNode } from "react";

import type { ListedPerson } from "../../lib/people.ts";
import type { User } from "../../lib/user.ts";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { explainProblem } from "./explain-problem.ts";
import { actionsFor, whyNoActions } from "./person-actions.ts";
import type { PersonAction } from "./person-actions.ts";

type PersonActionsProps = { me: User; person: ListedPerson; onChanged: (done: string) => void };

export function PersonActions({ me, person, onChanged }: PersonActionsProps): ReactNode {
  const [asked, setAsked] = useState<PersonAction | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const actions = actionsFor(me, person);

  async function run(action: PersonAction): Promise<void> {
    if (isWorking) {
      return;
    }
    setIsWorking(true);
    setProblem(null);
    try {
      await action.run("");
      onChanged(action.done);
    } catch (error) {
      setProblem(explainProblem(error));
    }
    setIsWorking(false);
  }

  return (
    <div className="person-actions">
      {actions.map((action) => (
        <button
          key={action.key}
          type="button"
          data-dangerous={action.isDangerous || undefined}
          aria-disabled={isWorking}
          onClick={() => {
            if (action.question) {
              setAsked(action);
            } else {
              void run(action);
            }
          }}
        >
          {action.label}
        </button>
      ))}
      {actions.length === 0 && <p>{whyNoActions(me, person)}</p>}
      {problem !== null && (
        <p className="desk-problem" role="alert">
          {problem}
        </p>
      )}
      {asked?.question && (
        <ConfirmDialog
          question={asked.question}
          action={{ label: asked.label, run: async (typed) => runAsked(asked, typed, onChanged) }}
          onClose={() => setAsked(null)}
        />
      )}
    </div>
  );
}

async function runAsked(
  action: PersonAction,
  typed: string,
  onChanged: PersonActionsProps["onChanged"],
): Promise<string | null> {
  try {
    await action.run(typed);
    onChanged(action.done);
    return null;
  } catch (error) {
    return explainProblem(error);
  }
}
