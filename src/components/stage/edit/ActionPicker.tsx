import { useCallback } from "react";
import type { ReactNode } from "react";

import { colorAt } from "../../../lib/plan/paint/coats.ts";
import type { Coat, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { freeMouse } from "../../held-mouse.ts";
import { wasPointedLast } from "../../use-pointing-mark.ts";
import { ActionMenu } from "./ActionMenu.tsx";
import type { Action } from "./actions.ts";
import { ActionWheel } from "./ActionWheel.tsx";
import { chooseSurface, CHOOSING_COLOR, isAsking, isPointing } from "./editing.ts";
import type { ChoosingColor, Editing, Paint, Place } from "./editing.ts";
import { PaintInHand } from "./PaintInHand.tsx";
import { PaintPicker } from "./PaintPicker.tsx";
import { Popover } from "./Popover.tsx";
import { useEditKeys } from "./use-edit-keys.ts";
import { useMouseHeld } from "./use-mouse-held.ts";

type ActionPickerProps = { coats: Coat[]; editing: Editing; walking: boolean };

export function ActionPicker({ coats, editing, walking }: ActionPickerProps): ReactNode {
  const { editor, choice, onChoice } = editing;
  const isChoosing = choice !== null;
  useEditKeys(editing, walking);
  return (
    <>
      <ChoiceStep coats={coats} editing={editing} />
      {!isAsking(choice) && isPointing(editing) && <Crosshair paint={editor.paint} />}
      {editor.paint && (
        <PaintInHand
          paint={editor.paint}
          editor={editor}
          isHidden={isChoosing}
          walking={walking}
          onChange={() => onChoice(CHOOSING_COLOR)}
          onList={() => onChoice(chooseSurface(null))}
        />
      )}
    </>
  );
}

function ChoiceStep({ coats, editing }: Pick<ActionPickerProps, "coats" | "editing">): ReactNode {
  const { choice, aimedAt, onChoice } = editing;
  const close = useCallback(() => onChoice(null), [onChoice]);

  function begin(action: Action | null, target: PaintTarget | null, place: Place | null): void {
    if (action) {
      freeMouse();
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
  return choice?.step === "colors" && <ColorStep choice={choice} editing={editing} onClose={close} />;
}

type ColorStepProps = { choice: ChoosingColor; editing: Editing; onClose: () => void };

function ColorStep({ choice, editing: { editor, onChoice }, onClose }: ColorStepProps): ReactNode {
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

function Crosshair({ paint }: { paint: Paint | null }): ReactNode {
  const isMouseHeld = useMouseHeld();
  return isMouseHeld && <span className="crosshair" style={{ backgroundColor: paint?.color ?? "" }} />;
}
