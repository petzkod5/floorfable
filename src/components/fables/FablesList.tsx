import type { ReactNode } from "react";

import { MAX_FABLES } from "../../lib/fable.ts";
import type { FableSummary } from "../../lib/fable.ts";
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
  const { status, fables, message, isWorking, isUpdating, discard } = saved;
  return (
    <div className="fables" aria-busy={isUpdating}>
      {message && <FableMessage text={message.text} isProblem={message.isProblem} />}
      {status === "failed" && (
        <FableMessage text="Your Fables couldn't be loaded. Open this menu again to retry." isProblem />
      )}
      {status === "loading" && <p>Loading your Fables…</p>}
      {status === "ready" && fables.length === 0 && <p>Your saved homes appear here.</p>}
      <ul className="fable-list">
        {fables.map((fable, index) => (
          <FableItem
            key={fable.id}
            fable={fable}
            id={rowIdOf(fable)}
            heir={heirOf(fables[index + 1] ?? fables[index - 1])}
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
    </div>
  );
}

function rowIdOf({ id }: FableSummary): string {
  return `fable-${id}`;
}

function heirOf(neighbor: FableSummary | undefined): string {
  return neighbor ? `#${rowIdOf(neighbor)} button:enabled` : "#home-panel h2";
}
