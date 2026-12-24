import type { ReactNode } from "react";

import { paintName } from "../../../lib/paint-colors.ts";
import { ChevronIcon } from "../../Icons.tsx";
import { ColorChip } from "./ColorChip.tsx";
import type { Editor, Paint } from "./editing.ts";

type PaintInHandProps = { paint: Paint; editor: Editor; isHidden: boolean; onChange: (() => void) | null };

export function PaintInHand({ paint: { color }, editor, isHidden, onChange }: PaintInHandProps): ReactNode {
  const { canUndo, onUndo, onPutAway } = editor;
  const name = color === null ? "Remove paint" : paintName(color);
  return (
    <div className="paint-in-hand" role="group" aria-label="Paint in hand" hidden={isHidden}>
      {onChange ? (
        <button type="button" title="Change color" onClick={onChange}>
          <ColorChip color={color} />
          {name}
          <ChevronIcon />
        </button>
      ) : (
        <p>
          <ColorChip color={color} />
          {name}
        </p>
      )}
      <button type="button" disabled={!canUndo} onClick={onUndo}>
        Undo
      </button>
      <button type="button" onClick={onPutAway}>
        Done
      </button>
    </div>
  );
}
