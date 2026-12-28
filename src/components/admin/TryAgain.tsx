import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { useFocusHeir } from "../use-focus-heir.ts";

type TryAgainProps = { problem: string; heir: string; onTry: () => Promise<void> };

export function TryAgain({ problem, heir, onTry }: TryAgainProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  const [isTrying, setIsTrying] = useState(false);
  useFocusHeir(button, heir);

  async function tryAgain(): Promise<void> {
    if (isTrying) {
      return;
    }
    setIsTrying(true);
    await onTry();
    setIsTrying(false);
  }

  return (
    <div className="desk-problem desk-try-again">
      <p role="alert">{problem}</p>
      <button
        ref={button}
        type="button"
        className="quiet desk-action"
        aria-disabled={isTrying}
        onClick={() => {
          void tryAgain();
        }}
      >
        {isTrying ? "Trying again…" : "Try again"}
      </button>
    </div>
  );
}
