import type { ReactNode } from "react";

import { WheelPlanContext } from "../../stage/edit/wheel-items.ts";
import { useIsTouch } from "../../use-is-touch.ts";
import type { StudioParts } from "../studio-parts.ts";
import { isChoosing } from "./is-choosing.ts";
import { useMouseHandover } from "./use-mouse-handover.ts";
import type { WalkMoment } from "./use-mouse-handover.ts";
import { planWheel } from "./walk-wheel.ts";

type WalkActionsProps = { studio: StudioParts; isPhotoOpen: boolean; children: ReactNode };

export function WalkActions({ studio, isPhotoOpen, children }: WalkActionsProps): ReactNode {
  const { homes, panel, decorating } = studio;
  const isTouch = useIsTouch();
  const whileWalking: WalkMoment = isPhotoOpen || isChoosing(studio) ? "choosing" : "walking";
  useMouseHandover(homes.mode === "walk" ? whileWalking : "away", () => {
    panel.close();
    decorating.onChoice(null);
  });
  return <WheelPlanContext value={planWheel(studio, !isTouch)}>{children}</WheelPlanContext>;
}
