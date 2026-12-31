import type { ReactNode } from "react";

import { NO_ROOM } from "../../../lib/fable.ts";
import type { Shelf } from "../library/use-shelf.ts";
import type { Autosave } from "../saving/autosave.ts";
import { describeStatus, isFailing } from "../saving/describe-status.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import { asCopy } from "../saving/work.ts";
import type { Work } from "../saving/work.ts";

type SaveLineProps = { autosave: Autosave<Work>; busy: boolean; shelf: Shelf };

export function SaveLine({ autosave, busy, shelf }: SaveLineProps): ReactNode {
  const { status, fableId } = useSaveState(autosave, (state) => state);
  const { isFull, titles } = shelf;
  const isFable = fableId !== null;
  const canCopy = isFable && !busy && !isFull && !isFailing(status);
  return (
    <div className="save-line">
      <p className={isFailing(status) ? "status failing" : "status"} role="status">
        {describeStatus(status)}
      </p>
      {isFable && (
        <button
          type="button"
          className="quiet"
          disabled={!canCopy}
          onClick={() => {
            void autosave.copy(asCopy(titles));
          }}
        >
          Duplicate
        </button>
      )}
      {isFable && isFull && <p className="full">{NO_ROOM}</p>}
    </div>
  );
}
