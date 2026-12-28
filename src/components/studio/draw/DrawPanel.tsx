import type { ReactNode } from "react";

import { READY_HOMES } from "../../../lib/actions/ready-homes.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { DrawTool } from "../../stage/draw/drawing.ts";
import { Switch } from "../../Switch.tsx";
import { describeShut, namesWithoutDoor } from "./describe-effects.ts";
import { FloorForm } from "./FloorForm.tsx";
import { NewRoomForm } from "./NewRoomForm.tsx";
import { NewWallForm } from "./NewWallForm.tsx";
import { OpeningChoice } from "./OpeningChoice.tsx";
import { RoomForm } from "./RoomForm.tsx";
import type { DrawingControl } from "./use-drawing.ts";
import { useFocusOnAdded } from "./use-focus-on-added.ts";
import { WallChoice } from "./WallChoice.tsx";
import { WallPanel } from "./WallPanel.tsx";

type DrawPanelProps = { drawing: DrawingControl; units: Units; onDone: () => void };

const TOOLS: { value: DrawTool; label: string }[] = [
  { value: "choose", label: "Choose" },
  { value: "room", label: "Add room" },
  { value: "divide", label: "Divide" },
  { value: "wall", label: "Add wall" },
  { value: "door", label: "Door" },
  { value: "window", label: "Window" },
  { value: "passage", label: "Passage" },
  { value: "close", label: "Close wall" },
];
const FIRST_HINT = "Drag across the sheet or click corner after corner to draw the first room, or type its size.";
const HINTS: Record<DrawTool, string> = {
  choose:
    "Click a room, a wall, a door or a window to change it, or drag it to move it. Drag an end of a chosen wall, door or window to move that end.",
  room: "Drag from corner to corner, or click each corner in turn. To close the shape, click the first corner again or press Enter. Hold Alt to draw without snapping.",
  divide: "Draw a line across a room. It becomes a wall.",
  wall: "Drag from one end of the wall to the other. Type a length while you drag to set it.",
  door: "Click a wall to put a door in it.",
  window: "Click an outside wall to put a window in it.",
  passage: "Click a wall between two rooms to open it.",
  close: "Click a door, window or passage to take it out.",
};

export function DrawPanel({ drawing, units, onDone }: DrawPanelProps): ReactNode {
  const { tool, changeTool, isEmpty } = drawing;
  const focusOnAdded = useFocusOnAdded(drawing);
  return (
    <div className="draw-tools">
      <div className="draw-top">
        <h2>{titleOf(drawing)}</h2>
        <button type="button" onClick={onDone}>
          Done
        </button>
      </div>
      {!isEmpty && <Switch label="Tool" options={TOOLS} value={tool} onChange={changeTool} />}
      <p className="draw-hint">{isEmpty ? FIRST_HINT : HINTS[tool]}</p>
      {tool === "room" && <NewRoomForm drawing={drawing} units={units} onAdded={focusOnAdded} />}
      {tool === "wall" && <NewWallForm drawing={drawing} units={units} />}
      {isEmpty ? <OtherStart drawing={drawing} /> : <RoomsAndFloor drawing={drawing} units={units} />}
    </div>
  );
}

function OtherStart({ drawing }: { drawing: DrawingControl }): ReactNode {
  if (!drawing.newFloor) {
    return <ReadyHomes drawing={drawing} />;
  }
  return (
    <div className="draw-buttons">
      <button type="button" onClick={() => drawing.dropFloor()}>
        Don&apos;t add this floor
      </button>
    </div>
  );
}

function RoomsAndFloor({ drawing, units }: Pick<DrawPanelProps, "drawing" | "units">): ReactNode {
  const { sketch, chosen, board } = drawing;
  const wall = board.walls.chosen;
  const room = sketch.rooms[chosen ?? -1];
  const shut = namesWithoutDoor(sketch);
  return (
    <>
      {shut.length > 0 && (
        <p className="draw-warning">{describeShut(shut)}. Pick a door or a passage and click a wall of it.</p>
      )}
      <RoomChoice drawing={drawing} />
      {room && chosen !== null && <RoomForm drawing={drawing} room={room} index={chosen} units={units} />}
      <WallChoice drawing={drawing} units={units} />
      {wall && <WallPanel drawing={drawing} wall={wall} units={units} />}
      <OpeningChoice drawing={drawing} units={units} />
      <FloorForm drawing={drawing} />
    </>
  );
}

function titleOf({ isEmpty, newFloor }: DrawingControl): string {
  if (newFloor) {
    return `Draw ${newFloor.name}`;
  }
  return isEmpty ? "Draw your home" : "Change rooms";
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

function RoomChoice({ drawing: { sketch, ids, chosen, choose } }: { drawing: DrawingControl }): ReactNode {
  return (
    <label className="draw-field">
      Room
      <select value={chosen ?? ""} onChange={({ target }) => choose(target.value === "" ? null : Number(target.value))}>
        <option value="">Choose a room</option>
        {sketch.rooms.map(({ name }, index) => (
          <option key={ids[index]} value={index}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
