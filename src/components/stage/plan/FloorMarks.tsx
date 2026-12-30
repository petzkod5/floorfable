import { useId } from "react";
import type { ReactNode } from "react";
import { Color } from "three";

import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { floorFor } from "../../../lib/materials.ts";
import { finishAt, floorPlaceOf } from "../../../lib/plan/flooring/flooring.ts";
import type { FloorMaterial, LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { pointsOf } from "./shapes.ts";

type FloorMarksProps = { level: Level; flooring: LaidFloor[] };
type PatternSize = { width: number; height: number; lines: string };

const BRIGHT = 0.18;
const PATTERNS: Record<FloorMaterial, PatternSize> = {
  wood: { width: 2.4, height: 0.6, lines: "M0 0H2.4M0 0.3H2.4M0.5 0V0.3M1.7 0.3V0.6" },
  tile: { width: 0.4, height: 0.4, lines: "M0 0H0.4M0 0V0.4" },
  concrete: { width: 0.9, height: 0.9, lines: "M0.1 0.2h0.03M0.5 0.1h0.03M0.75 0.45h0.03M0.3 0.55h0.03M0.6 0.8h0.03" },
  carpet: { width: 0.4, height: 0.4, lines: "M0.05 0.15l0.05 -0.09l0.05 0.09M0.25 0.35l0.05 -0.09l0.05 0.09" },
};

export function FloorMarks({ level, flooring }: FloorMarksProps): ReactNode {
  const id = useId();
  const { plan, placed, storey } = level;
  const finishes = plan.rooms.map((room) => finishAt(flooring, floorPlaceOf(room, storey)));
  const rooms = placed.rooms.map((room, index) => ({ ...room, finish: finishes[index] ?? null }));
  const patterns = new Map(
    finishes.flatMap((finish) => (finish ? [[`${finish.material}-${toneOn(finish.color)}`, finish] as const] : [])),
  );
  return (
    <>
      <defs>
        {[...patterns].map(([name, { material, color }]) => (
          <FloorPattern key={name} id={`${id}${name}`} material={material} tone={toneOn(color)} />
        ))}
      </defs>
      {withKeys(rooms, ({ name }) => name).map(({ key, item: { finish, ...room } }) => (
        <g key={key}>
          <polygon
            className={isOpenBelow(room) ? "plan-hole" : "plan-floor"}
            data-floor={floorFor(room.kind)}
            data-chosen={finish ? "" : undefined}
            style={finish ? { fill: finish.color } : undefined}
            points={pointsOf(room.corners)}
          />
          {finish && (
            <polygon
              className="plan-floor-pattern"
              fill={`url(#${id}${finish.material}-${toneOn(finish.color)})`}
              points={pointsOf(room.corners)}
            />
          )}
        </g>
      ))}
    </>
  );
}

function FloorPattern({ id, material, tone }: { id: string; material: FloorMaterial; tone: string }): ReactNode {
  const { width, height, lines } = PATTERNS[material];
  return (
    <pattern id={id} width={width} height={height} patternUnits="userSpaceOnUse">
      <path className="plan-floor-lines" data-material={material} data-tone={tone} d={lines} />
    </pattern>
  );
}

function toneOn(color: string): "dark" | "light" {
  const { r: red, g: green, b: blue } = new Color(color);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > BRIGHT ? "dark" : "light";
}
