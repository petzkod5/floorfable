import { useRef } from "react";
import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import { EnlargeIcon } from "../../Icons.tsx";
import { useSingleKeys } from "../../single-keys.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";
import type { Home } from "../home.ts";
import { RoomHere } from "../walk/RoomHere.tsx";

type PlanWindowToolsProps = { home: Home; poses: PoseStore; units: Units; onWalk: (() => void) | null };

export function PlanWindowTools({ home, poses, units, onWalk }: PlanWindowToolsProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, MODE_IN_USE);
  const hasSingleKeys = useSingleKeys();
  const level = home.shown === null ? undefined : home.house.levels[home.shown];
  const roomHere = level && <RoomHere level={level} poses={poses} units={units} />;
  if (!onWalk) {
    return <div className="sr-only">{roomHere}</div>;
  }
  return (
    <>
      {roomHere}
      <button
        ref={button}
        type="button"
        className="window-button"
        aria-label="Walk from here"
        aria-keyshortcuts={hasSingleKeys ? "M" : undefined}
        onClick={onWalk}
      >
        <EnlargeIcon />
        <span className="tip" aria-hidden="true">
          Walk from here {hasSingleKeys && <kbd>M</kbd>}
        </span>
      </button>
    </>
  );
}
