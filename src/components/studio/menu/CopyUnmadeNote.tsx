import type { ReactNode } from "react";

import { CloseIcon } from "../../Icons.tsx";
import type { Autosave } from "../saving/autosave.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import type { Work } from "../saving/work.ts";

export function CopyUnmadeNote({ autosave }: { autosave: Autosave<Work> }): ReactNode {
  const isCopyUnmade = useSaveState(autosave, (state) => state.isCopyUnmade);
  return isCopyUnmade ? (
    <div className="note problem">
      <p role="alert">
        The duplicate wasn&apos;t made.
        <small>Your last changes have to be saved first, and they couldn&apos;t be.</small>
      </p>
      <button
        type="button"
        className="quiet dismiss"
        aria-label="Dismiss this message"
        onClick={() => autosave.dismissUnmadeCopy()}
      >
        <CloseIcon />
      </button>
    </div>
  ) : null;
}
