import { useCallback } from "react";
import type { ReactNode } from "react";

import { colorAt } from "../../../lib/plan/paint/coats.ts";
import type { Coat, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { freeMouse } from "../../held-mouse.ts";
import type { Carrying } from "../hand/carrying.ts";
import { ActionMenu } from "./ActionMenu.tsx";
import { BacksplashStep } from "./BacksplashStep.tsx";
import { ColorStep } from "./ColorStep.tsx";
import type { Editing, Place } from "./editing.ts";
import { Popover } from "./Popover.tsx";
import { WheelStep } from "./WheelStep.tsx";

export type ChoiceStepProps = { coats: Coat[]; editing: Editing; carrying: Carrying };

export function ChoiceStep({ coats, editing, carrying }: ChoiceStepProps): ReactNode {
  const { choice, onChoice } = editing;
  const close = useCallback(() => onChoice(null), [onChoice]);

  function choosePaint(target: PaintTarget | null, place: Place | null): void {
    freeMouse();
    onChoice({ step: "colors", target, place, trying: null });
  }

  if (choice?.step === "wheel") {
    return (
      <WheelStep
        choice={choice}
        editing={editing}
        carrying={carrying}
        onPaint={(target) => choosePaint(target, null)}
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
  if (choice?.step === "backsplash") {
    return <BacksplashStep choice={choice} carrying={carrying} onClose={close} />;
  }
  return choice?.step === "colors" && <ColorStep choice={choice} editing={editing} onClose={close} />;
}
