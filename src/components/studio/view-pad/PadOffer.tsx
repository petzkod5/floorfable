import { useRef } from "react";
import type { ReactNode } from "react";

import { useFocusHeir } from "../../use-focus-heir.ts";
import { showViewButtons } from "./view-buttons.ts";

export function PadOffer(): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, ".view-pad button");
  return (
    <button ref={button} type="button" className="pad-offer" onClick={() => showViewButtons(true)}>
      Use buttons instead
    </button>
  );
}
