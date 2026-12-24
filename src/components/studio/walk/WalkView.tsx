import type { ReactNode } from "react";

import type { House } from "../../../lib/house/house.ts";
import type { Destination } from "../../stage/destination.ts";
import type { PoseStore } from "../../stage/pose-store.ts";
import type { ViewSettings } from "../view-settings.ts";
import { Compass } from "./Compass.tsx";
import { RoomHere } from "./RoomHere.tsx";
import { usePose } from "./use-pose.ts";

type WalkViewProps = {
  house: House;
  poses: PoseStore;
  settings: ViewSettings;
  onGoToRoom: (destination: Destination) => void;
};

export function WalkView({ house, poses, settings, onGoToRoom }: WalkViewProps): ReactNode {
  const { units, daylight } = settings;
  const floor = usePose(poses, (pose) => pose.floor);
  const level = floor === null ? undefined : house.levels[floor];
  if (floor === null || !level) {
    return null;
  }
  return (
    <div className="walk-view">
      <Compass
        level={level}
        poses={poses}
        facing={daylight.sun?.facing ?? 0}
        units={units}
        onGoToRoom={(room) => onGoToRoom({ floor, room })}
      />
      <RoomHere level={level} poses={poses} units={units} />
    </div>
  );
}
