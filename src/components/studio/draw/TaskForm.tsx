import type { ReactNode } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import { describeShut, namesWithoutDoor } from "./describe-effects.ts";
import { FloorsForm } from "./FloorsForm.tsx";
import { NewRoomForm } from "./NewRoomForm.tsx";
import { NewWallForm } from "./NewWallForm.tsx";
import { OpeningChoice } from "./OpeningChoice.tsx";
import { RoomChoice } from "./RoomChoice.tsx";
import { StairsForm } from "./StairsForm.tsx";
import type { DrawingControl } from "./use-drawing.ts";
import { useFocusOnAdded } from "./use-focus-on-added.ts";
import { WallChoice } from "./WallChoice.tsx";

type TaskFormProps = { drawing: DrawingControl; units: Units };

export function TaskForm({ drawing, units }: TaskFormProps): ReactNode {
  const { task, sketch } = drawing;
  const focusOnAdded = useFocusOnAdded(drawing);
  if (task === "room") {
    return <NewRoomForm drawing={drawing} units={units} onAdded={focusOnAdded} />;
  }
  if (task === "wall") {
    return <NewWallForm drawing={drawing} units={units} />;
  }
  if (task === "stairs") {
    return <StairsForm drawing={drawing} />;
  }
  if (task === "floors") {
    return <FloorsForm drawing={drawing} />;
  }
  if (task === "choose") {
    return (
      <>
        <ShutRooms names={namesWithoutDoor(sketch)} />
        <RoomChoice drawing={drawing} />
        <WallChoice drawing={drawing} units={units} />
        <OpeningChoice drawing={drawing} units={units} />
      </>
    );
  }
  return <ShutRooms names={task === "door" ? namesWithoutDoor(sketch) : []} />;
}

function ShutRooms({ names }: { names: string[] }): ReactNode {
  return names.length > 0 && <p className="draw-warning">{describeShut(names)}.</p>;
}
