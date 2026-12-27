import type { ReactNode } from "react";

import { READY_HOMES } from "../../../lib/actions/ready-homes.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { DrawTool } from "../../stage/draw/drawing.ts";
import { Switch } from "../../Switch.tsx";
import type { Homes } from "../use-homes.ts";
import { FloorForm } from "./FloorForm.tsx";
import { NewRoomForm } from "./NewRoomForm.tsx";
import { RoomForm } from "./RoomForm.tsx";
import type { DrawingControl } from "./use-drawing.ts";

type DrawPanelProps = { drawing: DrawingControl; homes: Homes; units: Units; onDone: () => void };

const TOOLS: { value: DrawTool; label: string }[] = [
  { value: "choose", label: "Choose" },
  { value: "room", label: "Add room" },
  { value: "divide", label: "Divide" },
  { value: "door", label: "Door" },
  { value: "window", label: "Window" },
  { value: "passage", label: "Passage" },
  { value: "close", label: "Close wall" },
];
const FIRST_HINT = "Drag across the sheet to draw the first room, or type its size.";
const HINTS: Record<DrawTool, string> = {
  choose: "Click a room to change it, or drag it to move it.",
  room: "Drag from corner to corner. Hold Alt to draw without snapping.",
  divide: "Draw a line across a room. It becomes a wall.",
  door: "Click a wall to put a door in it.",
  window: "Click an outside wall to put a window in it.",
  passage: "Click a wall between two rooms to open it.",
  close: "Click a door, window or passage to take it out.",
};

export function DrawPanel({ drawing, homes, units, onDone }: DrawPanelProps): ReactNode {
  const { tool, changeTool, isEmpty, sketch, chosen } = drawing;
  const room = sketch.rooms[chosen ?? -1];
  return (
    <div className="draw-tools">
      <div className="draw-top">
        <h2>{isEmpty ? "Draw your home" : "Change rooms"}</h2>
        <button type="button" onClick={onDone}>
          Done
        </button>
      </div>
      {!isEmpty && <Switch label="Tool" options={TOOLS} value={tool} onChange={changeTool} />}
      <p className="draw-hint">{isEmpty ? FIRST_HINT : HINTS[tool]}</p>
      {tool === "room" && <NewRoomForm drawing={drawing} units={units} />}
      {isEmpty ? <ReadyHomes drawing={drawing} /> : <RoomChoice drawing={drawing} />}
      {room && chosen !== null && <RoomForm drawing={drawing} room={room} index={chosen} units={units} />}
      {!isEmpty && <FloorForm drawing={drawing} homes={homes} />}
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
