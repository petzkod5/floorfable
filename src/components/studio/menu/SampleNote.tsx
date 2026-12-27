import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { CloseIcon } from "../../Icons.tsx";
import { isSample } from "../home.ts";
import type { Autosave } from "../saving/autosave.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import type { Work } from "../saving/work.ts";
import type { Homes } from "../use-homes.ts";
import { PlanFileInput } from "./PlanFileInput.tsx";

type SampleNoteProps = {
  homes: Homes;
  autosave: Autosave<Work>;
  isWanted: boolean;
  hasFables: boolean;
  onSeeFables: () => void;
};

export function SampleNote({ homes, autosave, isWanted, hasFables, onSeeFables }: SampleNoteProps): ReactNode {
  const { home, mode, building, progress, waiting, upload } = homes;
  const picker = useRef<HTMLInputElement>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const isUntouched = useSaveState(autosave, ({ status }) => status === "unkept") && isSample(home);
  const hasOwnPlan = building !== null || progress !== null || waiting.homes.length > 0;
  const isInTheWay = hasOwnPlan || isDismissed || mode !== "model";
  if (!isWanted || !isUntouched || isInTheWay) {
    return null;
  }
  return (
    <div className="note sample-note">
      <p>
        This is a sample house
        <small>
          Upload a floor plan to see your own. Pictures of its pages are sent to Claude to be read.{" "}
          <a href="/privacy#who-sees-your-plans" target="_blank" rel="noreferrer">
            Who sees your plans
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </small>
      </p>
      <button
        type="button"
        className="quiet dismiss"
        aria-label="Dismiss this message"
        onClick={() => setIsDismissed(true)}
      >
        <CloseIcon />
      </button>
      <div className="sample-choices">
        <button type="button" className="quiet" onClick={() => picker.current?.click()}>
          Upload a floor plan
        </button>
        {hasFables && (
          <button type="button" className="quiet" onClick={onSeeFables}>
            Your Fables
          </button>
        )}
      </div>
      <PlanFileInput ref={picker} onFile={(file) => upload([file])} />
    </div>
  );
}
