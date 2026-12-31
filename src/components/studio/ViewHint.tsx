import { useMemo } from "react";
import type { ReactNode } from "react";

import { climbsFrom } from "../../lib/house/climbs.ts";
import { furnishHouse } from "../../lib/house/furnish-house.ts";
import { useSingleKeys } from "../single-keys.ts";
import type { Editor } from "../stage/edit/editing.ts";
import type { ViewMode } from "../stage/view-mode.ts";
import { useIsTouch } from "../use-is-touch.ts";
import { useAreDone } from "../used-hints.ts";
import type { Home } from "./home.ts";
import { hintFor } from "./view-hints.ts";
import { PadOffer } from "./view-pad/PadOffer.tsx";
import { useViewButtons } from "./view-pad/view-buttons.ts";

type ViewHintProps = {
  home: Home;
  mode: ViewMode;
  editor: Editor | null;
  isFurnished: boolean;
  isAdding: boolean;
};

export function ViewHint({ home, mode, editor, isFurnished, isAdding }: ViewHintProps): ReactNode {
  const isTouch = useIsTouch();
  const onFloor = useMemo(() => findOnFloor(home), [home]);
  const hasButtons = useViewButtons();
  const { text, until, whileFocused } = hintFor({
    mode,
    editor,
    isOutside: home.shown === null,
    isAdding,
    isTouch,
    hasFurniture: isFurnished && onFloor.hasFurniture,
    hasStairs: onFloor.hasStairs,
    hasSingleKeys: useSingleKeys(),
    hasButtons,
  });
  const isUsed = useAreDone(until) && until.length > 0;
  const isAboutTurning = mode !== "plan" && until.length > 0;
  const isShown = text !== "" && !isUsed && !(isAboutTurning && hasButtons);
  return (
    <p className="hint">
      {isShown && <span className="with-view">{text}</span>}
      {whileFocused.map(({ on, text: keys }) => (
        <span key={on} className={on}>
          {keys}
        </span>
      ))}
      {isShown && isAboutTurning && <PadOffer mode={mode} />}
    </p>
  );
}

function findOnFloor({ house, shown }: Home): Record<"hasFurniture" | "hasStairs", boolean> {
  const level = shown === null ? undefined : house.levels[shown];
  return {
    hasFurniture: shown !== null && (furnishHouse(house)[shown] ?? []).length > 0,
    hasStairs: level !== undefined && climbsFrom(house, level).some(({ to }) => to !== null),
  };
}
