import type { ReactNode, Ref } from "react";

import { floorFor } from "../../../lib/materials.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Bounds } from "../../../lib/plan/geometry.ts";
import type { Plan, Room } from "../../../lib/plan/model.ts";
import { colorAt } from "../../../lib/plan/paint/coats.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { spotOnFace } from "../../../lib/plan/paint/stretches.ts";
import type { Surface } from "../../../lib/plan/paint/surfaces.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { PieceMark } from "./PieceMark.tsx";
import { WallMarks } from "./WallMarks.tsx";

import styles from "./plan-drawing.module.css";

type PlanDrawingProps = {
  ref?: Ref<SVGSVGElement>;
  plan: Plan;
  frame: Bounds;
  pieces: ShownPiece[];
  coats: Coat[];
  surfaces: Surface[];
  lit?: string | null;
  onEnterRoom?: (room: Room | null) => void;
  children?: ReactNode;
};

export function PlanDrawing(props: PlanDrawingProps): ReactNode {
  const { ref, plan, frame, pieces, coats, surfaces, lit = null, onEnterRoom, children } = props;
  const { left, right, top, bottom } = frame;
  return (
    <svg
      ref={ref}
      className={styles["plan"]}
      viewBox={`${left} ${top} ${right - left} ${bottom - top}`}
      aria-hidden="true"
    >
      {withKeys(plan.rooms, ({ name }) => name).map(({ key, item: room }) => (
        <polygon
          key={key}
          className={styles["room"]}
          data-floor={floorFor(room.kind)}
          data-lit={lit === room.name}
          points={room.corners.map(({ x, z }) => `${x},${z}`).join(" ")}
          onPointerEnter={() => onEnterRoom?.(room)}
          onPointerLeave={() => onEnterRoom?.(null)}
        />
      ))}
      {withKeys(pieces, describePlace).map(({ key, item: piece }) => (
        <PieceMark key={key} piece={piece} />
      ))}
      <WallMarks walls={plan.walls} />
      <PaintMarks coats={coats} surfaces={surfaces} />
      {children}
    </svg>
  );
}

function PaintMarks({ coats, surfaces }: { coats: Coat[]; surfaces: Surface[] }): ReactNode {
  return surfaces.flatMap(({ at, stretches }) => {
    const color = colorAt(coats, at);
    return color === null
      ? []
      : withKeys(stretches, ({ side, from }) => `${at.x},${at.z},${side},${from}`).map(({ key, item: stretch }) => {
          const start = spotOnFace(stretch, stretch.from, 0.04);
          const end = spotOnFace(stretch, stretch.to, 0.04);
          return (
            <line
              key={key}
              className={styles["paint"]}
              stroke={color}
              x1={start.x}
              y1={start.z}
              x2={end.x}
              y2={end.z}
            />
          );
        });
  });
}

function describePlace({ type, at }: ShownPiece): string {
  return `${type},${at.x},${at.z}`;
}
