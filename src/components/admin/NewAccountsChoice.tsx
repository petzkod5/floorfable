import { useId, useState } from "react";
import type { ReactNode } from "react";

import { NEW_ACCOUNTS_NAMES } from "../../lib/access-rules.ts";
import type { NewAccounts } from "../../lib/access-rules.ts";
import { saveNewAccounts } from "./admin-api.ts";
import { explainProblem } from "./explain-problem.ts";
import { NEW_ACCOUNTS_CHOICES, NEW_ACCOUNTS_MEANINGS } from "./words.ts";

type NewAccountsChoiceProps = { newAccounts: NewAccounts; onSaved: (newAccounts: NewAccounts) => void };

export function NewAccountsChoice({ newAccounts, onSaved }: NewAccountsChoiceProps): ReactNode {
  const titleId = useId();
  const [wanted, setWanted] = useState<NewAccounts | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const shown = wanted ?? newAccounts;

  async function choose(choice: NewAccounts): Promise<void> {
    if (choice === shown || wanted !== null) {
      return;
    }
    setWanted(choice);
    setProblem(null);
    try {
      await saveNewAccounts(choice);
      onSaved(choice);
    } catch (error) {
      setProblem(explainProblem(error));
    }
    setWanted(null);
  }

  return (
    <>
      <h2 id={titleId}>New accounts</h2>
      <div className="desk-choice" role="group" aria-labelledby={titleId} aria-busy={wanted !== null}>
        {NEW_ACCOUNTS_CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={choice === shown}
            onClick={() => {
              void choose(choice);
            }}
          >
            {NEW_ACCOUNTS_NAMES[choice]}
          </button>
        ))}
      </div>
      <p role="status">{wanted === null ? NEW_ACCOUNTS_MEANINGS[newAccounts] : "Saving…"}</p>
      {problem !== null && (
        <p className="desk-problem" role="alert">
          That wasn&apos;t saved. {problem}
        </p>
      )}
    </>
  );
}
