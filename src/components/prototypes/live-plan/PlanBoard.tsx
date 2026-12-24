import { useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { centroidOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import { frameAround } from "../shared/plan-frame.ts";
import { PlanDrawing } from "../shared/PlanDrawing.tsx";
import type { Prototype } from "../shared/use-prototype.ts";
import { DragArea } from "./DragArea.tsx";
import { PieceGrips } from "./PieceGrips.tsx";
import { You } from "./You.tsx";

import styles from "./live-plan.module.css";

type PlanBoardProps = {
  prototype: Prototype;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onMovePiece: (id: string, at: Spot) => void;
};

export function PlanBoard({ prototype, selected, onSelect, onMovePiece }: PlanBoardProps): ReactNode {
  const { plan, pieces, isFurnished, coats, surfaces, units, poses, steerTo } = prototype;
  const drawing = useRef<SVGSVGElement>(null);
  const frame = useMemo(() => frameAround(plan, 0.5), [plan]);

  function stand(at: Spot): void {
    steerTo({ at, heading: poses.get().heading });
  }

  return (
    <div className={styles["board"]}>
      <PlanDrawing
        ref={drawing}
        plan={plan}
        frame={frame}
        pieces={isFurnished ? pieces : []}
        coats={coats}
        surfaces={surfaces}
      >
        <You prototype={prototype} drawing={drawing} part="sight" />
        {plan.rooms.map((room) => {
          const { x, z } = centroidOf(room.corners);
          return (
            <text key={room.name} x={x} y={z}>
              {room.name}
              <tspan x={x} dy="0.29">
                {formatArea(room.area, units)}
              </tspan>
            </text>
          );
        })}
        <DragArea
          drawing={drawing}
          onStart={(spot) => {
            onSelect(null);
            stand(spot);
            return stand;
          }}
        >
          <rect
            className={styles["floor"]}
            x={frame.left}
            y={frame.top}
            width={frame.right - frame.left}
            height={frame.bottom - frame.top}
          />
        </DragArea>
        {isFurnished && (
          <PieceGrips pieces={pieces} selected={selected} drawing={drawing} onSelect={onSelect} onMove={onMovePiece} />
        )}
        <You prototype={prototype} drawing={drawing} part="marker" />
      </PlanDrawing>
    </div>
  );
}
