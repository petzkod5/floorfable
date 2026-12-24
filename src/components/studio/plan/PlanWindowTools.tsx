import { useRef } from "react";
import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import { EnlargeIcon } from "../../Icons.tsx";
import type { PoseStore } from "../../stage/pose-store.ts";
import { useFocusHeir } from "../../use-focus-heir.ts";
import { MODE_IN_USE } from "../dock/tool.ts";
import type { Home } from "../home.ts";
import { RoomHere } from "../walk/RoomHere.tsx";

type PlanWindowToolsProps = { home: Home; poses: PoseStore; units: Units; onWalk: () => void };

export function PlanWindowTools({ home, poses, units, onWalk }: PlanWindowToolsProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, MODE_IN_USE);
  const level = home.shown === null ? undefined : home.house.levels[home.shown];
  return (
    <>
      {level && <RoomHere level={level} poses={poses} units={units} />}
      <button
        ref={button}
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
