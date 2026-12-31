import type { ReactNode } from "react";

import { READY_HOMES } from "../../../lib/actions/ready-homes.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { BUILDING_TASKS } from "./building-tasks.ts";
import { NewRoomForm } from "./NewRoomForm.tsx";
import { OpeningPanel } from "./OpeningPanel.tsx";
import { RoomForm } from "./RoomForm.tsx";
import { TaskForm } from "./TaskForm.tsx";
import type { DrawingControl } from "./use-drawing.ts";
import { useFocusOnAdded } from "./use-focus-on-added.ts";
import { WallPanel } from "./WallPanel.tsx";

type DrawPanelProps = { drawing: DrawingControl; units: Units };

const FIRST_HINT = "Drag across the sheet or click corner after corner to draw the first room, or type its size.";
const OPENING_NAMES = { door: "Door", window: "Window", passage: "Passage" };

export function DrawPanel({ drawing, units }: DrawPanelProps): ReactNode {
  const { isEmpty, task } = drawing;
  if (isEmpty) {
    return <FirstRoom drawing={drawing} units={units} />;
  }
  const { label, detail } = BUILDING_TASKS[task];
  return (
    <div className="draw-tools">
      {task === "choose" && isAnythingChosen(drawing) ? (
        <ChosenForm drawing={drawing} units={units} />
      ) : (
        <>
          <h2>{label}</h2>
          <p className="draw-hint">{detail}</p>
          <TaskForm drawing={drawing} units={units} />
        </>
      )}
    </div>
  );
}

function FirstRoom({ drawing, units }: DrawPanelProps): ReactNode {
  const { newFloor } = drawing;
  const focusOnAdded = useFocusOnAdded(drawing);
  return (
    <div className="draw-tools">
      <h2>{newFloor ? `Draw ${newFloor.name}` : "Draw your home"}</h2>
      <p className="draw-hint">{FIRST_HINT}</p>
      <NewRoomForm drawing={drawing} units={units} onAdded={focusOnAdded} />
      {newFloor ? (
        <div className="draw-buttons">
          <button type="button" onClick={() => drawing.dropFloor()}>
            Don&apos;t add this floor
          </button>
        </div>
      ) : (
        <ReadyHomes drawing={drawing} />
      )}
    </div>
  );
}

function ReadyHomes({ drawing }: { drawing: DrawingControl }): ReactNode {
  return (
    <section className="ready-homes">
      <h3>Or begin with a home and change it</h3>
      {READY_HOMES.map((ready) => (
        <button key={ready.name} type="button" onClick={() => drawing.beginWith(ready)}>
          {ready.name}
          <small>{ready.about}</small>
        </button>
      ))}
    </section>
  );
}

function ChosenForm({ drawing, units }: DrawPanelProps): ReactNode {
  const { sketch, chosen, board, choose } = drawing;
  const wall = board.walls.chosen;
  const opening = board.openings.chosen;
  const room = sketch.rooms[chosen ?? -1];
  return (
    <>
      <div className="draw-top">
        <h2>{opening ? OPENING_NAMES[opening.kind] : (room?.name ?? "Wall")}</h2>
        <button type="button" onClick={() => choose(null)}>
          Deselect
        </button>
      </div>
      {opening && <OpeningPanel drawing={drawing} opening={opening} units={units} />}
      {wall && <WallPanel drawing={drawing} wall={wall} units={units} />}
      {room && chosen !== null && <RoomForm drawing={drawing} room={room} index={chosen} units={units} />}
    </>
  );
}

function isAnythingChosen({ chosen, board: { walls, openings } }: DrawingControl): boolean {
  return chosen !== null || walls.chosen !== null || openings.chosen !== null;
}
