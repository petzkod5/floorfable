import type { ReactNode } from "react";

import { MAX_FABLES } from "../../lib/fable.ts";
import { FableItem } from "./FableItem.tsx";
import { FableMessage } from "./FableMessage.tsx";
import type { SavedFables } from "./use-saved-fables.ts";

type FablesListProps = {
  saved: SavedFables;
  shownId: string | null;
  busy: boolean;
  onOpen: (id: string) => void;
};

export function FablesList({ saved, shownId, busy, onOpen }: FablesListProps): ReactNode {
  const { status, fables, message, isWorking, discard } = saved;
  return (
    <div className="fables">
      {message?.about === "deleting" && <FableMessage text={message.text} isProblem={message.isProblem} />}
      {status === "failed" && (
        <FableMessage text="Your saved Fables couldn't be loaded. Reload the page to try again." isProblem />
      )}
      {status === "loading" && <p aria-busy="true">Loading your Fables…</p>}
      {status === "ready" && fables.length === 0 && (
        <p>Nothing saved yet. Save this plan and it will be here next time you sign in.</p>
      )}
      <ul className="fable-list">
        {fables.map((fable) => (
          <FableItem
            key={fable.id}
            fable={fable}
            isShown={fable.id === shownId}
            busy={busy || isWorking}
            onOpen={() => onOpen(fable.id)}
            onDelete={() => discard(fable.id)}
          />
        ))}
      </ul>
      {status === "ready" && (
        <p>
          {fables.length} of {MAX_FABLES} Fables used.
        </p>
      )}
      <p>A Fable keeps the plan, its furniture and paint, the name and your settings: units, and the sun.</p>
    </div>
  );
}
