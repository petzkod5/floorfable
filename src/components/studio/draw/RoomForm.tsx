import type { ReactNode } from "react";

import { KIND_NAMES } from "../../../lib/draw/kind-names.ts";
import type { DrawnRoom } from "../../../lib/draw/sketch.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { JoinRow } from "./JoinRow.tsx";
import { KindChoice } from "./KindChoice.tsx";
import { NameInput } from "./NameInput.tsx";
import { CopyAndRemove, DivideButtons, MoveButtons } from "./RoomButtons.tsx";
import type { DrawingControl } from "./use-drawing.ts";
import { WallForm } from "./WallForm.tsx";

type RoomFormProps = { drawing: DrawingControl; room: DrawnRoom; index: number; units: Units };

const LONGEST_NAME = 80;

export function RoomForm({ drawing, room, index, units }: RoomFormProps): ReactNode {
  const { floor, ids, perform } = drawing;
  const id = ids[index] ?? "";
  const change = (changes: Partial<Pick<DrawnRoom, "name" | "kind">>, done: string): void => {
    perform({ name: "change-rooms", input: { floor, rooms: [{ id, ...changes }] } }, done);
  };
  return (
    <div className="draw-room-form">
      <div className="draw-fields">
        <NameInput
          key={`${floor} ${index}`}
          label="Name"
          value={room.name}
          longest={LONGEST_NAME}
          onRename={(name) => change({ name }, `Named it ${name}`)}
        />
        <KindChoice
          value={room.kind}
          onChange={(kind) => change({ kind }, `Changed ${room.name} to ${KIND_NAMES[kind]}`)}
        />
      </div>
      <MoveButtons drawing={drawing} id={id} units={units} />
      <DivideButtons drawing={drawing} room={room} id={id} />
      <JoinRow key={`join ${id}`} drawing={drawing} index={index} id={id} />
      <WallForm key={`walls ${id}`} drawing={drawing} index={index} />
      <CopyAndRemove drawing={drawing} room={room} id={id} />
    </div>
  );
}
