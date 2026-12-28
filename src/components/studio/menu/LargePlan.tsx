import { useCallback, useId } from "react";
import type { CSSProperties, ReactNode } from "react";

import { AddIcon, CloseIcon, LessIcon } from "../../Icons.tsx";
import type { HomeFloor } from "../home.ts";
import { planFrameOf } from "./plan-frame.ts";
import { PlanOverlay } from "./PlanOverlay.tsx";
import { useZoom } from "./use-zoom.ts";

type LargePlanProps = { floor: HomeFloor; onMissing: () => void; onClose: () => void };
type Sizes = CSSProperties & Record<"--zoom" | "--aspect", number>;

const KEY_STEP = 60;
const STEPS_BY_KEY = new Map([
  ["ArrowLeft", [-KEY_STEP, 0]],
  ["ArrowRight", [KEY_STEP, 0]],
  ["ArrowUp", [0, -KEY_STEP]],
  ["ArrowDown", [0, KEY_STEP]],
]);

export function LargePlan({ floor, onMissing, onClose }: LargePlanProps): ReactNode {
  const id = useId();
  const { width, height } = planFrameOf(floor);
  const aspect = width / height;
  const { frame, zoom, isSmallest, isLargest, zoomOut, zoomIn } = useZoom(aspect);
  const sizes: Sizes = { "--zoom": zoom, "--aspect": aspect };

  const open = useCallback(
    (dialog: HTMLDialogElement) => {
      const listeners = new AbortController();
      dialog.addEventListener("keydown", (event) => moveByKey(event, frame.current), { signal: listeners.signal });
      dialog.showModal();
      return () => listeners.abort();
    },
    [frame],
  );

  return (
    <dialog ref={open} className="large-plan" aria-labelledby={id} onClose={onClose}>
      <header>
        <h2 id={id}>{floor.name}</h2>
        <button type="button" className="quiet" aria-label="Smaller" aria-disabled={isSmallest} onClick={zoomOut}>
          <LessIcon />
        </button>
        <button type="button" className="quiet" aria-label="Larger" aria-disabled={isLargest} onClick={zoomIn}>
          <AddIcon />
        </button>
        <form method="dialog">
          <button type="submit" className="quiet" aria-label="Close">
            <CloseIcon />
          </button>
        </form>
      </header>
      <div ref={frame} className="large-plan-frame">
        <div style={sizes}>
          <PlanOverlay floor={floor} onMissing={onMissing} />
        </div>
      </div>
    </dialog>
  );
}

function moveByKey(event: KeyboardEvent, box: HTMLElement | null): void {
  event.stopPropagation();
  const [left = 0, top = 0] = STEPS_BY_KEY.get(event.key) ?? [];
  if (left !== 0 || top !== 0) {
    event.preventDefault();
    box?.scrollBy({ left, top });
  }
}
