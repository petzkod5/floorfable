import type { ReactNode } from "react";

import type { Sketch } from "../../../lib/draw/sketch.ts";
import { describeWall } from "../../../lib/draw/wall-names.ts";
import type { Stretch } from "../../../lib/draw/wall-stretches.ts";
import type { Segment } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import type { WallBoard } from "./drawing.ts";
import type { WallKeys } from "./use-wall-keys.ts";

type WallLinesProps = { walls: WallBoard; sketch: Sketch; units: Units; pixelsPerMeter: number; keys: WallKeys };

const WIDTH = 16;
const HANDLE = 7;

export function WallLines({ walls, sketch, units, pixelsPerMeter, keys }: WallLinesProps): ReactNode {
  return withKeys(walls.all, keyOf).map(({ key, item: wall }) => {
    const { start, end } = wall.line;
    const isChosen = wall === walls.chosen;
    return (
      <line
        key={key}
        className={isChosen ? "draw-wall chosen" : "draw-wall"}
        role="button"
        tabIndex={0}
        aria-pressed={isChosen}
        aria-label={describeWall(wall, sketch, units)}
        x1={start.x}
        y1={start.z}
        x2={end.x}
        y2={end.z}
        strokeWidth={Math.max(WIDTH / pixelsPerMeter, wall.wall.thickness)}
        onFocus={() => walls.onChoose(wall)}
        onBlur={() => keys.settle()}
        onKeyDown={(event) => keys.press(event, wall)}
      />
    );
  });
}

export function LineHandles({ line, pixelsPerMeter }: { line: Segment; pixelsPerMeter: number }): ReactNode {
  const { start, end } = line;
  return [start, end].map(({ x, z }) => (
    <circle key={`${x},${z}`} className="draw-handle" cx={x} cy={z} r={HANDLE / pixelsPerMeter} />
  ));
}

function keyOf({ line: { start, end } }: Stretch): string {
  return [start.x, start.z, end.x, end.z].map((place) => place.toFixed(2)).join(",");
}
