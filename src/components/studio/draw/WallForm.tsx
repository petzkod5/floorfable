import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import { wallsOfRoom } from "../../../lib/draw/walls-of-room.ts";
import type { OpeningKind } from "../../../lib/plan/schema.ts";
import type { DrawingControl } from "./use-drawing.ts";

const OPENINGS: { kind: OpeningKind; label: string }[] = [
  { kind: "door", label: "Door" },
  { kind: "window", label: "Window" },
  { kind: "passage", label: "Passage" },
];

const NO_PLACE = "There is not enough free wall in the middle of that side";

export function WallForm({ drawing, index }: { drawing: DrawingControl; index: number }): ReactNode {
  const { floor, sketch, perform } = drawing;
  const walls = useMemo(() => wallsOfRoom(sketch, index), [sketch, index]);
  const [picked, setPicked] = useState(0);
  const wall = walls[picked] ?? walls[0];
  if (!wall) {
    return null;
  }
  const { at } = wall;

  function add(kind: OpeningKind): void {
    perform({ name: "add-openings", input: { floor, openings: [{ kind, at }] } }, `Added a ${kind}`, NO_PLACE);
  }

  return (
    <div className="draw-buttons">
      <label>
        Add to wall{" "}
        <select value={walls.indexOf(wall)} onChange={({ target }) => setPicked(Number(target.value))}>
          {walls.map(({ label, at: { x, z } }, place) => (
            <option key={`${x},${z}`} value={place}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {OPENINGS.map(({ kind, label }) => (
        <button key={kind} type="button" aria-label={`Add a ${kind}`} onClick={() => add(kind)}>
          {label}
        </button>
      ))}
    </div>
  );
}
