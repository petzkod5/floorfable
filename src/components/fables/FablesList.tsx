import type { ReactNode } from "react";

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
  const { fables, message, isWorking, isUpdating, discard } = saved;
  return (
    <div className="fables" aria-busy={isUpdating}>
      {message && <FableMessage text={message.text} isProblem={message.isProblem} />}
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
            onDelete={() => discard(fable)}
          />
        ))}
      </ul>
    </div>
  );
}

function rowIdOf({ id }: FableSummary): string {
  return `fable-${id}`;
}

function heirOf(neighbor: FableSummary | undefined): string {
  return neighbor ? `#${rowIdOf(neighbor)} button:enabled` : "#library h1";
}
