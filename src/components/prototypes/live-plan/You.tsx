import { useMemo } from "react";
import type { ReactNode } from "react";

import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Plan } from "../../../lib/plan/model.ts";
import { findBarriers, forward } from "../../../lib/plan/walk.ts";
import type { Barrier } from "../../../lib/plan/walk.ts";
import type { Prototype } from "../shared/use-prototype.ts";
import { usePose } from "../shared/use-room-here.ts";
import { DragArea } from "./DragArea.tsx";
import type { Drawing } from "./DragArea.tsx";
import { seenArea } from "./sight.ts";

import styles from "./live-plan.module.css";

type YouProps = { prototype: Prototype; drawing: Drawing; part: "sight" | "marker" };

const FIELD_OF_VIEW = 1.62;
const HANDLE = 0.95;

export function You({ prototype, drawing, part }: YouProps): ReactNode {
  const { plan, poses, steerTo } = prototype;
  const pose = usePose(poses);
  const walls = useMemo(() => [...findBarriers(plan), ...outline(plan)], [plan]);
  const { x, z, heading } = pose;
  const way = forward(heading);

  if (part === "sight") {
    const area = seenArea(pose, FIELD_OF_VIEW, walls);
    return <polygon className={styles["sight"]} points={area.map((spot) => `${spot.x},${spot.z}`).join(" ")} />;
  }

  function turn(toward: Spot): void {
    const { x: atX, z: atZ } = poses.get();
    steerTo({ at: { x: atX, z: atZ }, heading: Math.atan2(atX - toward.x, atZ - toward.z) });
  }

  function move(at: Spot): void {
    steerTo({ at, heading: poses.get().heading });
  }

  return (
    <g className={styles["you"]}>
      <line x1={x} y1={z} x2={x + way.x * HANDLE} y2={z + way.z * HANDLE} />
      <DragArea drawing={drawing} onStart={() => move}>
        <circle cx={x} cy={z} r={0.25} />
      </DragArea>
      <DragArea drawing={drawing} onStart={() => turn}>
        <circle className={styles["turn"]} cx={x + way.x * HANDLE} cy={z + way.z * HANDLE} r={0.15} />
      </DragArea>
    </g>
  );
}

function outline({ walls }: Plan): Barrier[] {
  return walls
    .filter(({ exterior }) => exterior)
    .map(({ start, end, length, thickness }) => ({ start, end, length, halfThickness: thickness / 2 }));
}
