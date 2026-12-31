import type { ReactNode } from "react";

import { KeyHint } from "./KeyHint.tsx";
import type { ReviewAction } from "./use-review-actions.ts";

export function ChoiceBar({ actions, isWorking }: { actions: ReviewAction[]; isWorking: boolean }): ReactNode {
  return (
    <div className="model-choices" role="group" aria-label="Your choice">
      {actions.map(({ letter, label, run }) => (
        <button
          key={letter}
          type="button"
          className="quiet"
          aria-disabled={isWorking || run === null}
          onClick={() => run?.()}
        >
          <span>
            {label} <KeyHint>{letter}</KeyHint>
          </span>
        </button>
      ))}
    </div>
  );
}
