import type { ReactNode } from "react";

import { ChoiceStep } from "./ChoiceStep.tsx";
import type { ChoiceStepProps } from "./ChoiceStep.tsx";
import { chooseSurface, CHOOSING_COLOR, isAsking, isPointing } from "./editing.ts";
import type { Paint } from "./editing.ts";
import { PaintInHand } from "./PaintInHand.tsx";
import { useEditKeys } from "./use-edit-keys.ts";
import { useMouseHeld } from "./use-mouse-held.ts";

type ActionPickerProps = ChoiceStepProps & { walking: boolean };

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

function Crosshair({ paint }: { paint: Paint | null }): ReactNode {
  const isMouseHeld = useMouseHeld();
  return isMouseHeld && <span className="crosshair" style={{ backgroundColor: paint?.color ?? "" }} />;
}
