import { useCallback, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import { colorAt } from "../../../lib/plan/paint/coats.ts";
import type { Coat, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { freeMouse } from "../../held-mouse.ts";
import type { Carrying } from "../hand/carrying.ts";
import { changePiece, isPieceChange } from "../hand/change-piece.ts";
import { ActionMenu } from "./ActionMenu.tsx";
import type { Action } from "./actions.ts";
import { ActionWheel } from "./ActionWheel.tsx";
import { ColorStep } from "./ColorStep.tsx";
import { chooseSurface, CHOOSING_COLOR, isAsking, isPointing } from "./editing.ts";
import type { Editing, Paint, Place } from "./editing.ts";
import { PaintInHand } from "./PaintInHand.tsx";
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
  const { arranging, furnitureWindow, piece, sight } = carrying;
  const seen = useSyncExternalStore(sight.subscribe, sight.get)?.piece ?? null;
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
    if (action) {
      furnish(action.does);
    }
  }

  function furnish(does: Action["does"]): void {
    if (does === "furnish") {
      furnitureWindow.onOpen();
    } else if (does === "put-away") {
      arranging?.onPutAway();
    } else if (isPieceChange(does) && seen && arranging) {
      changePiece(does, seen, arranging);
    }
  }

  function isOff({ does }: Action): boolean {
    return (does === "put-away" && piece === null) || (isPieceChange(does) && seen === null);
  }

  if (choice?.step === "wheel") {
    return <ActionWheel isOff={isOff} onLetGo={(action) => begin(action, choice.target ?? aimedAt.current)} />;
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

function Crosshair({ paint }: { paint: Paint | null }): ReactNode {
  const isMouseHeld = useMouseHeld();
  return isMouseHeld && <span className="crosshair" style={{ backgroundColor: paint?.color ?? "" }} />;
}
