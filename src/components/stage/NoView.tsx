import { useRef } from "react";
import type { ReactNode } from "react";

import { MODE_IN_USE, useFocusHeir } from "../use-focus-heir.ts";
import type { Graphics, Trouble } from "./graphics.ts";

type NoViewProps = Pick<Graphics, "onTryAgain" | "onOpenPlan"> & { trouble: Trouble };

const WORDS: Record<Trouble, { title: string; advice: string }> = {
  unsupported: {
    title: "This browser can't show 3D",
    advice: "Update it, or open Floorfable in another one, such as Chrome, Edge, Firefox or Safari.",
  },
  blocked: {
    title: "3D can't start right now",
    advice:
      "Wait two minutes and try again. If that doesn't help, update your browser, turn on its hardware acceleration, or use another one.",
  },
  failed: {
    title: "The 3D view stopped",
    advice: "This can happen once in a while. Nothing you changed is lost.",
  },
};

export function NoView({ trouble, onTryAgain, onOpenPlan }: NoViewProps): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  useFocusHeir(box, MODE_IN_USE);
  const { title, advice } = WORDS[trouble];
  return (
    <div ref={box} className="no-view">
      <div role="alert">
        <h2>{title}</h2>
        <p>{advice}</p>
        {onOpenPlan && <p>The plan, your Fables and the menu still work.</p>}
      </div>
      <div className="no-view-actions">
        {trouble !== "unsupported" && (
          <button type="button" className="quiet" onClick={onTryAgain}>
            Try again
          </button>
        )}
        {onOpenPlan && (
          <button type="button" className="quiet" onClick={onOpenPlan}>
            Open the plan
          </button>
        )}
      </div>
    </div>
  );
}
