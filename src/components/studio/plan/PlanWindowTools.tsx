import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import { EnlargeIcon } from "../../Icons.tsx";
import type { PoseStore } from "../../stage/pose-store.ts";
import type { Home } from "../home.ts";
import { RoomHere } from "../walk/RoomHere.tsx";

type PlanWindowToolsProps = { home: Home; poses: PoseStore; units: Units; onWalk: () => void };

export function PlanWindowTools({ home, poses, units, onWalk }: PlanWindowToolsProps): ReactNode {
  const level = home.shown === null ? undefined : home.house.levels[home.shown];
  return (
    <>
      {level && <RoomHere level={level} poses={poses} units={units} />}
      <button
        type="button"
        className="window-button"
        aria-label="Walk from here"
        aria-keyshortcuts="M"
        onClick={onWalk}
      >
        <EnlargeIcon />
        <span className="tip" aria-hidden="true">
          Walk from here <kbd>M</kbd>
        </span>
      </button>
    </>
  );
}
