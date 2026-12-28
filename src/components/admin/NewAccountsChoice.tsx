import { useId } from "react";
import type { ReactNode } from "react";

import { NEW_ACCOUNTS_NAMES, newAccountsSchema } from "../../lib/access-rules.ts";
import type { NewAccounts } from "../../lib/access-rules.ts";
import type { SavedSettings } from "./saved-settings.ts";
import { NEW_ACCOUNTS_MEANINGS } from "./words.ts";

type NewAccountsChoiceProps = {
  newAccounts: NewAccounts;
  wanted: NewAccounts | null;
  problem: string | null;
  onChange: SavedSettings["change"];
};

export function NewAccountsChoice({ newAccounts, wanted, problem, onChange }: NewAccountsChoiceProps): ReactNode {
  const titleId = useId();
  return (
    <>
      <h2 id={titleId}>New accounts</h2>
      <div className="desk-choice" role="group" aria-labelledby={titleId} aria-busy={wanted !== null}>
        {newAccountsSchema.options.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={choice === newAccounts}
            data-wanted={choice === wanted || undefined}
            onClick={() => {
              if (choice !== newAccounts) {
                void onChange({ newAccounts: choice });
              }
            }}
          >
            {NEW_ACCOUNTS_NAMES[choice]}
          </button>
        ))}
      </div>
      <p role="status">
        {wanted === null ? NEW_ACCOUNTS_MEANINGS[newAccounts] : `Changing to ${NEW_ACCOUNTS_NAMES[wanted]}…`}
      </p>
      {problem !== null && (
        <p className="desk-problem" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}
