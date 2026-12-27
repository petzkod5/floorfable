import type { ReactNode } from "react";

import { wasPointedLast } from "../../use-pointing-mark.ts";
import { chooseSurface } from "./editing.ts";
import type { ChoosingColor, Editing } from "./editing.ts";
import { PaintPicker } from "./PaintPicker.tsx";
import { Popover } from "./Popover.tsx";

type ColorStepProps = { choice: ChoosingColor; editing: Editing; onClose: () => void };

export function ColorStep({ choice, editing: { editor, onChoice }, onClose }: ColorStepProps): ReactNode {
  const { target, place, trying } = choice;

  function closeOrPutAway(): void {
    onClose();
    if (!editor.paint) {
      editor.onPutAway();
    }
  }

  return (
    <Popover label="Paint" place={place} onClose={onClose} onEscape={closeOrPutAway}>
      <PaintPicker
        title={(place && target?.name) ?? "Paint"}
        inHand={editor.paint}
        trying={trying}
        onTry={(paint) => onChoice({ ...choice, trying: paint })}
        onPick={(paint) => {
          onChoice(wasPointedLast() || place ? null : chooseSurface(null));
          editor.onPick(paint, place ? target : null);
        }}
      />
    </Popover>
  );
}
