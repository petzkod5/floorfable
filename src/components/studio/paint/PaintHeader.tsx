import type { ReactNode } from "react";

import { paintName } from "../../../lib/paint-colors.ts";
import { ChevronIcon, CloseIcon } from "../../Icons.tsx";
import { ColorChip } from "../../stage/edit/ColorChip.tsx";
import { CHOOSING_COLOR } from "../../stage/edit/editing.ts";
import type { PaintInUse } from "./coloring.ts";

export function PaintHeader({ inUse: { paint, onChoice } }: { inUse: PaintInUse }): ReactNode {
  return (
    <header>
      <h2>Paint</h2>
      <button type="button" title="Change color" onClick={() => onChoice(CHOOSING_COLOR)}>
        <ColorChip color={paint.color} />
        {paint.color === null ? "Remove paint" : paintName(paint.color)}
        <ChevronIcon />
      </button>
      <button type="button" aria-label="Close the list" title="Close the list" onClick={() => onChoice(null)}>
        <CloseIcon />
      </button>
    </header>
  );
}
