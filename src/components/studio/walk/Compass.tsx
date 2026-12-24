import { useMemo } from "react";
import type { ReactNode } from "react";

import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import { useCompass } from "./use-compass.ts";

type CompassProps = {
  level: Level;
  poses: PoseStore;
  facing: number;
  units: Units;
  onGoToRoom: (room: number) => void;
};

const BEARINGS = Array.from({ length: 24 }, (_, index) => index * 15);
const LETTERS = new Map([
  [0, "N"],
  [90, "E"],
  [180, "S"],
  [270, "W"],
]);

export function Compass({ level, poses, facing, units, onGoToRoom }: CompassProps): ReactNode {
  const rooms = useMemo(
    () =>
      level.placed.rooms
        .map((room, index) => ({ room, index }))
        .filter(({ room }) => room.kind !== "outdoor" && !isOpenBelow(room)),
    [level],
  );
  const { strip, list } = useCompass({ poses, bearings: BEARINGS, rooms, facing, units });
  return (
    <div className="compass">
      <div ref={strip} className="compass-marks" aria-hidden="true">
        {BEARINGS.map((bearing) => (
          <span key={bearing}>{LETTERS.get(bearing)}</span>
        ))}
      </div>
      <div ref={list} className="compass-rooms" role="group" aria-label="Rooms in front of you">
        {withKeys(rooms, ({ room }) => room.name).map(({ key, item: { room, index } }) => (
          <button key={key} type="button" tabIndex={-1} onClick={() => onGoToRoom(index)}>
            {room.name} <small />
          </button>
        ))}
      </div>
    </div>
  );
}
