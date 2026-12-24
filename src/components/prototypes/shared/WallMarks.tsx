import type { ReactNode } from "react";

import type { Opening, Wall } from "../../../lib/plan/model.ts";
import { pointOnWall, WALL_HEIGHT, wallPieces } from "../../../lib/plan/walls.ts";
import { withKeys } from "../../../lib/with-keys.ts";

import styles from "./plan-drawing.module.css";

export function WallMarks({ walls }: { walls: Wall[] }): ReactNode {
  return withKeys(walls, ({ start, end }) => `${start.x},${start.z},${end.x},${end.z}`).map(({ key, item: wall }) => (
    <g key={key}>
      {wallPieces(wall)
        .filter(({ bottom, top }) => bottom === 0 && top === WALL_HEIGHT)
        .map(({ from, to }) => (
          <WallLine key={from} wall={wall} from={from} to={to} width={wall.thickness} />
        ))}
      {wall.openings.map((opening) => (
        <OpeningMark key={opening.from} wall={wall} opening={opening} />
      ))}
    </g>
  ));
}

type WallLineProps = { wall: Wall; from: number; to: number; width?: number };

function WallLine({ wall, from, to, width }: WallLineProps): ReactNode {
  const start = pointOnWall(wall, from);
  const end = pointOnWall(wall, to);
  return (
    <line
      className={width === undefined ? styles["glass"] : styles["wall"]}
      x1={start.x}
      y1={start.z}
      x2={end.x}
      y2={end.z}
      strokeWidth={width}
    />
  );
}

function OpeningMark({ wall, opening: { kind, from, to } }: { wall: Wall; opening: Opening }): ReactNode {
  if (kind === "window") {
    const { x, z } = wall.start;
    const turn = (Math.atan2(wall.end.z - z, wall.end.x - x) * 180) / Math.PI;
    return (
      <g transform={`translate(${x} ${z}) rotate(${turn})`} className={styles["glass"]} fill="none">
        <rect x={from} y={-wall.thickness / 2} width={to - from} height={wall.thickness} />
        <line x1={from} x2={to} />
      </g>
    );
  }
  if (kind === "door") {
    return <DoorSwing wall={wall} from={from} to={to} />;
  }
  return null;
}

function DoorSwing({ wall, from, to }: { wall: Wall; from: number; to: number }): ReactNode {
  const hinge = pointOnWall(wall, from);
  const latch = pointOnWall(wall, to);
  const reach = to - from;
  const open = { x: hinge.x + (latch.z - hinge.z), z: hinge.z - (latch.x - hinge.x) };
  return (
    <path
      className={styles["swing"]}
      d={`M${hinge.x} ${hinge.z}L${open.x} ${open.z}A${reach} ${reach} 0 0 1 ${latch.x} ${latch.z}`}
    />
  );
}
