import { useRef } from "react";
import type { ReactNode } from "react";

import type { ViewMode } from "../../stage/view-mode.ts";
import { useFocusHeir } from "../../use-focus-heir.ts";
import { useIsTouch } from "../../use-is-touch.ts";
import { showViewButtons } from "./view-buttons.ts";

export function PadOffer({ mode }: { mode: ViewMode }): ReactNode {
  const hasWalkArrows = useIsTouch() && mode === "walk";
  return hasWalkArrows ? null : <Offer />;
}

function Offer(): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, ".view-pad button");
  return (
    <button ref={button} type="button" className="pad-offer" onClick={() => showViewButtons(true)}>
      Use buttons instead
    </button>
  );
}
