import { useRef, useState } from "react";
import type { MouseEvent, ReactNode } from "react";

import { centroidOf } from "../../../lib/plan/geometry.ts";
import type { Room } from "../../../lib/plan/model.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import { frameAround, spotUnder } from "../shared/plan-frame.ts";
import { PlanDrawing } from "../shared/PlanDrawing.tsx";
import type { Prototype } from "../shared/use-prototype.ts";
import { usePose } from "../shared/use-room-here.ts";

import styles from "./inside.module.css";

const ROOM_NAME = 0.3;
const AREA = 0.24;

export function MapSheet({ prototype, onClose }: { prototype: Prototype; onClose: () => void }): ReactNode {
  const { plan, pieces, isFurnished, coats, surfaces, units, poses, walkTo } = prototype;
  const [lit, setLit] = useState<Room | null>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const { x, z, heading } = usePose(poses);

  function go(event: MouseEvent): void {
    const spot = drawing.current && spotUnder(drawing.current, event);
    if (spot) {
      walkTo(spot);
    }
    onClose();
  }

  return (
    <button type="button" className={styles["map"]} aria-label="Map. Click a spot to stand there." onClick={go}>
      <PlanDrawing
        ref={drawing}
        plan={plan}
        frame={frameAround(plan, 0.6)}
        pieces={isFurnished ? pieces : []}
        coats={coats}
        surfaces={surfaces}
        lit={lit?.name ?? null}
        onEnterRoom={setLit}
      >
        {plan.rooms.map((room) => {
          const middle = centroidOf(room.corners);
          return (
            <text key={room.name} x={middle.x} y={middle.z} fontSize={ROOM_NAME}>
              {room.name}
              <tspan x={middle.x} dy={ROOM_NAME} fontSize={AREA}>
                {formatArea(room.area, units)}
              </tspan>
            </text>
          );
        })}
        <g transform={`translate(${x} ${z}) rotate(${(-heading * 180) / Math.PI})`}>
          <path d="M0 -0.42 0.3 0.3 0 0.14 -0.3 0.3Z" />
        </g>
      </PlanDrawing>
    </button>
  );
}
