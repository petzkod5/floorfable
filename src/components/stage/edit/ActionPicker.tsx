import { useCallback } from "react";
import type { ReactNode } from "react";

import { colorAt } from "../../../lib/plan/paint/coats.ts";
import type { Coat, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { freeMouse } from "../../held-mouse.ts";
import { wasPointedLast } from "../../use-pointing-mark.ts";
import type { Carrying } from "../hand/carrying.ts";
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

type ActionPickerProps = { coats: Coat[]; editing: Editing; walking: boolean; carrying: Carrying };

export function ActionPicker({ coats, editing, walking, carrying }: ActionPickerProps): ReactNode {
  const { editor, choice, onChoice } = editing;
  const isChoosing = choice !== null;
  useEditKeys(editing, walking, walking && !carrying.furnitureWindow.isOpen);
  return (
    <>
      <ChoiceStep coats={coats} editing={editing} carrying={carrying} />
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

function ChoiceStep({ coats, editing, carrying }: Omit<ActionPickerProps, "walking">): ReactNode {
  const { choice, aimedAt, onChoice } = editing;
  const close = useCallback(() => onChoice(null), [onChoice]);

  function choosePaint(target: PaintTarget | null, place: Place | null): void {
    freeMouse();
    onChoice({ step: "colors", target, place, trying: null });
  }

  function begin(action: Action | null, target: PaintTarget | null): void {
    if (action?.does === "paint") {
      choosePaint(target, null);
      return;
    }
    onChoice(null);
    if (action?.does === "furnish") {
      carrying.furnitureWindow.onOpen();
    } else if (action) {
      carrying.arranging?.onPutAway();
    }
  }

  if (choice?.step === "wheel") {
    return (
      <ActionWheel
        isHandFull={carrying.piece !== null}
        onLetGo={(action) => begin(action, choice.target ?? aimedAt.current)}
      />
    );
  }
  if (choice?.step === "menu") {
    const { target, place } = choice;
    return (
      <Popover label={target.name} place={place} onClose={close}>
        <ActionMenu target={target} color={colorAt(coats, target.at)} onPaint={() => choosePaint(target, place)} />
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
