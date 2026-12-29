import type { ReactNode } from "react";

import { KeyHints } from "../../KeyHints.tsx";
import type { KeyHint } from "../../KeyHints.tsx";
import { useMouseHeld } from "../../stage/edit/use-mouse-held.ts";
import { inHandOf } from "../../stage/hand/carrying.ts";
import { useIsTouch } from "../../use-is-touch.ts";
import { useAreDone } from "../../used-hints.ts";
import type { Deed } from "../../used-hints.ts";
import type { StudioParts } from "../studio-parts.ts";
import { Hotbar } from "./Hotbar.tsx";
import { isChoosing } from "./is-choosing.ts";

type Hands = { hasKeys: boolean; isTouch: boolean; isMouseHeld: boolean; hasWalked: boolean };

const WALKING: Deed[] = ["walk"];

export function WalkHud({ studio }: { studio: StudioParts }): ReactNode {
  const isTouch = useIsTouch();
  const isMouseHeld = useMouseHeld();
  const hasWalked = useAreDone(WALKING);
  const { panel, settings, decorating } = studio;
  const hands = { hasKeys: settings.hasSingleKeys && !isTouch, isTouch, isMouseHeld, hasWalked };
  const isOnWheel = decorating.choice?.step === "wheel";
  return (
    <div className="walk-hud">
      {!isTouch && <Hotbar studio={studio} />}
      {!isOnWheel && panel.name !== "add" && <KeyHints hints={hintsFor(studio, hands)} />}
    </div>
  );
}

function hintsFor(studio: StudioParts, { hasKeys, isTouch, isMouseHeld, hasWalked }: Hands): KeyHint[] {
  const { panel, decorating, toolbox, arranging } = studio;
  const onKey = (key: string): string[] => (hasKeys ? [key] : []);
  if (isChoosing(studio)) {
    return [
      ...(decorating.choice?.step === "colors" && hasKeys ? [{ keys: ["1–9"], does: "Keep the color here" }] : []),
      { keys: isTouch ? [] : ["Esc"], does: "Walk on", onUse: () => walkOn({ panel, decorating }) },
    ];
  }
  const actions: KeyHint = {
    keys: onKey("E"),
    does: "Actions",
    onUse: () => decorating.onChoice({ step: "wheel", target: null, staysOpen: true }),
  };
  if (isTouch) {
    return [actions];
  }
  const isHandFull = inHandOf(arranging) !== null;
  return [
    actions,
    ...(isHandFull ? [] : [{ keys: onKey("Q"), does: "Furniture", onUse: toolbox("simple").use }]),
    ...(hasWalked ? [] : [{ keys: ["W", "A", "S", "D"], does: "Walk" }]),
    isMouseHeld ? { keys: ["Esc"], does: "Free the mouse" } : { keys: ["Click"], does: "Look around" },
  ];
}

function walkOn({ panel, decorating }: Pick<StudioParts, "panel" | "decorating">): void {
  panel.close();
  decorating.onChoice(null);
}
