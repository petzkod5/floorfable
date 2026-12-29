import { useState } from "react";
import type { ReactNode } from "react";

import { sketchOfLevel } from "../../../lib/draw/redraw-floors.ts";
import { STAIR_SHAPES, STAIR_WIDTH, findStairPlace } from "../../../lib/draw/stair-shapes.ts";
import type { StairShape } from "../../../lib/draw/stair-shapes.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { DrawingControl } from "./use-drawing.ts";

const SHAPE_NAMES: Record<StairShape, string> = { straight: "Straight", L: "L-shaped", U: "U-shaped" };
const NO_ROOM =
  "Those stairs don't fit. They need a free stretch here, and the same place free above. Try another shape";

export function StairsForm({ drawing }: { drawing: DrawingControl }): ReactNode {
  const { levels } = drawing.home.house;
  const above = levels[levels.findIndex(({ storey }) => storey === drawing.floor) + 1];
  return above ? (
    <StairsTo drawing={drawing} above={above} />
  ) : (
    <p className="draw-warning">There&apos;s no floor above this one. Add one with Floors, or go down a floor.</p>
  );
}

function StairsTo({ drawing, above }: { drawing: DrawingControl; above: Level }): ReactNode {
  const { floor, sketch, chosen, perform, say } = drawing;
  const [shape, setShape] = useState<StairShape>("straight");
  const up = sketch.stairs.find(({ way }) => way === "up")?.path[0];

  function add(): void {
    const path = findPath(shape, drawing, above);
    if (path) {
      perform({ name: "add-stairs", input: { floor, path, width: STAIR_WIDTH } }, `Added stairs to ${above.name}`);
    } else {
      say(NO_ROOM);
    }
  }

  function remove(at: Spot): void {
    perform({ name: "remove-stairs", input: { floor, at } }, "Removed the stairs");
  }

  return (
    <div className="draw-buttons">
      <label>
        Stairs to {above.name}{" "}
        <select
          value={shape}
          onChange={({ target }) => setShape(STAIR_SHAPES.find((one) => one === target.value) ?? "straight")}
        >
          {STAIR_SHAPES.map((one) => (
            <option key={one} value={one}>
              {SHAPE_NAMES[one]}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={add}>
        {chosen === null ? "Add stairs" : "Add stairs in this room"}
      </button>
      {up && (
        <button type="button" onClick={() => remove(up)}>
          Remove stairs
        </button>
      )}
    </div>
  );
}

function findPath(shape: StairShape, { sketch, chosen }: DrawingControl, above: Level): Spot[] | null {
  const floors = { below: sketch, above: sketchOfLevel(above) };
  const room = sketch.rooms[chosen ?? -1];
  for (const { corners } of room ? [room] : sketch.rooms) {
    const path = findStairPlace(shape, corners, floors);
    if (path) {
      return path;
    }
  }
  return null;
}
