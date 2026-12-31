import { memo } from "react";
import type { ReactNode } from "react";

import type { Level } from "../../../lib/house/level.ts";
import { cornersOf, wallBox } from "../../../lib/plan/box.ts";
import { colorAt } from "../../../lib/plan/paint/coats.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { spotOnFace } from "../../../lib/plan/paint/stretches.ts";
import type { Stretch } from "../../../lib/plan/paint/stretches.ts";
import type { Surface } from "../../../lib/plan/paint/surfaces.ts";
import { solidStretches, wallPieces } from "../../../lib/plan/walls.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { OpeningMark } from "./OpeningMark.tsx";
import { pathAround } from "./shapes.ts";

type WallMarksProps = { level: Level; surfaces: Surface[]; coats: Coat[] };

const CORNER = 0.1;

export const WallMarks = memo<WallMarksProps>(DrawnWalls);

function DrawnWalls({ level, surfaces, coats }: WallMarksProps): ReactNode {
  const { walls } = level.plan;
  const solid = walls.flatMap((wall) => solidStretches(wall).map((stretch) => cornersOf(wallBox(wall, stretch))));
  const openings = walls.flatMap((wall) => wall.openings.map((opening) => ({ wall, opening })));
  return (
    <g transform={`translate(${level.shift.x} ${level.shift.z})`}>
      <path className="plan-walls" d={pathAround(solid)} />
      <PaintMarks surfaces={surfaces} coats={coats} storey={level.storey} />
      {withKeys(openings, ({ wall: { start, end }, opening }) => `${start.x},${start.z},${end.x},${opening.from}`).map(
        ({ key, item: { wall, opening } }) => (
          <OpeningMark key={key} wall={wall} opening={opening} level={level} />
        ),
      )}
    </g>
  );
}

function PaintMarks({ surfaces, coats, storey }: Omit<WallMarksProps, "level"> & { storey: number }): ReactNode {
  return surfaces.map(({ at, stretches }) => {
    const color = colorAt(coats, { ...at, storey });
    return (
      color !== null && (
        <path
          key={`${at.x},${at.z}`}
          className="plan-paint"
          stroke={color}
          d={stretches.flatMap((stretch) => painted(stretch)).join("")}
        />
      )
    );
  });
}

function painted(stretch: Stretch): string[] {
  return wallPieces(stretch.wall)
    .filter(({ material, bottom }) => material === "wall" && bottom === 0)
    .map(({ from, to }) => ({
      from: Math.max(from, stretch.from + CORNER),
      to: Math.min(to, stretch.to - CORNER),
    }))
    .filter(({ from, to }) => to > from)
    .map(({ from, to }) => {
      const start = spotOnFace(stretch, from);
      const end = spotOnFace(stretch, to);
      return `M${start.x} ${start.z}L${end.x} ${end.z}`;
    });
}
