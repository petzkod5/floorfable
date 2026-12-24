import { useCallback } from "react";
import type { ReactNode } from "react";

import { colorAt } from "../../../lib/plan/paint/coats.ts";
import type { Coat, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { ActionMenu } from "./ActionMenu.tsx";
import type { Action } from "./actions.ts";
import { ActionWheel } from "./ActionWheel.tsx";
import { CHOOSING_COLOR, isPointing } from "./editing.ts";
import type { ChoosingColor, Editing, Paint, Place } from "./editing.ts";
import { PaintInHand } from "./PaintInHand.tsx";
import { PaintPicker } from "./PaintPicker.tsx";
import { Popover } from "./Popover.tsx";
import { useEditKeys } from "./use-edit-keys.ts";
import { useMouseHeld } from "./use-mouse-held.ts";

type ActionPickerProps = { coats: Coat[]; editing: Editing; walking: boolean };

export function ActionPicker({ coats, editing, walking }: ActionPickerProps): ReactNode {
  const { editor, choice, aimedAt, onChoice } = editing;
  const close = useCallback(() => onChoice(null), [onChoice]);
  useEditKeys(editing, walking);

  function begin(action: Action | null, target: PaintTarget | null, place: Place | null): void {
    if (action) {
      document.exitPointerLock();
    }
    onChoice(action && action.begin(target, place));
  }

  if (choice?.step === "wheel") {
    return <ActionWheel onLetGo={(action) => begin(action, choice.target ?? aimedAt.current, null)} />;
  }
  if (choice?.step === "menu") {
    const { target, place } = choice;
    return (
      <Popover label={target.name} place={place} onClose={close}>
        <ActionMenu
          target={target}
          color={colorAt(coats, target.at)}
          onChoose={(action) => begin(action, target, place)}
        />
      </Popover>
    );
  }
  if (choice?.step === "colors") {
    return <ColorStep choice={choice} editing={editing} onClose={close} />;
  }
  return (
    <>
      {isPointing(editing) && <Crosshair paint={editor.paint} />}
      {editor.paint && (
        <PaintInHand paint={editor.paint} editor={editor} onChange={walking ? null : () => onChoice(CHOOSING_COLOR)} />
      )}
    </>
  );
}

type ColorStepProps = { choice: ChoosingColor; editing: Editing; onClose: () => void };

function ColorStep({ choice, editing: { editor, onChoice }, onClose }: ColorStepProps): ReactNode {
  const { target, place, trying } = choice;
  return (
    <Popover label="Paint" place={place} onClose={onClose}>
      <PaintPicker
        title={(place && target?.name) ?? "Paint"}
        inHand={editor.paint}
        trying={trying}
        onTry={(paint) => onChoice({ ...choice, trying: paint })}
        onPick={(paint) => {
          onClose();
          editor.onPick(paint, place && target ? target.at : null);
        }}
      />
    </Popover>
  );
}

function Crosshair({ paint }: { paint: Paint | null }): ReactNode {
  const isMouseHeld = useMouseHeld();
  return isMouseHeld && <span className="crosshair" style={{ backgroundColor: paint?.color ?? "" }} />;
}
