import { useState } from "react";
import type { ReactNode } from "react";

import type { ListedPerson } from "../../lib/people.ts";
import type { User } from "../../lib/user.ts";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { isDoubleClick } from "./double-click.ts";
import { actionsFor, whyNoActions } from "./person-actions.ts";
import type { PersonAction } from "./person-actions.ts";
import type { PersonChange } from "./use-person-change.ts";

type PersonActionsProps = { me: User; person: ListedPerson; isOutdated: boolean; change: PersonChange };

export function PersonActions({ me, person, isOutdated, change }: PersonActionsProps): ReactNode {
  const [asked, setAsked] = useState<PersonAction | null>(null);
  const actions = actionsFor(me, person);
  const isBusy = change.isWorking || isOutdated;

  function start(action: PersonAction): void {
    if (isBusy || isDoubleClick()) {
      return;
    }
    if (action.question) {
      setAsked(action);
    } else {
      void change.run(action, "");
    }
  }

  return (
    <div className="person-actions">
      {actions.map((action) => (
        <button
          key={action.key}
          type="button"
          data-dangerous={action.isDangerous || undefined}
          aria-disabled={isBusy}
          onClick={() => start(action)}
        >
          {action.label}
        </button>
      ))}
      {actions.length === 0 && <p>{whyNoActions(me, person)}</p>}
      {asked?.question && (
        <ConfirmDialog
          question={asked.question}
          action={{ label: asked.label, run: async (typed) => change.run(asked, typed) }}
          onClose={() => setAsked(null)}
        />
      )}
    </div>
  );
}
