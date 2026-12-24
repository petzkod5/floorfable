import type { ReactNode } from "react";

import { boundsOf } from "../../../lib/plan/geometry.ts";
import type { Bounds } from "../../../lib/plan/geometry.ts";
import { frameAround, widen } from "../shared/plan-frame.ts";
import { PlanDrawing } from "../shared/PlanDrawing.tsx";
import type { Prototype } from "../shared/use-prototype.ts";

import styles from "./rooms.module.css";

type RoomStripProps = { prototype: Prototype; shown: number; onShow: (index: number) => void };

export function RoomStrip({ prototype, shown, onShow }: RoomStripProps): ReactNode {
  const { plan } = prototype;
  return (
    <nav className={styles["strip"]} aria-label="Rooms">
      <Tile
        prototype={prototype}
        frame={frameAround(plan, 0.3)}
        name="Whole home"
        isShown={shown === -1}
        onShow={() => onShow(-1)}
      />
      {plan.rooms.map((room, index) => (
        <Tile
          key={room.name}
          prototype={prototype}
          frame={widen(boundsOf(room.corners), 0.15)}
          name={room.name}
          isShown={shown === index}
          onShow={() => onShow(index)}
        />
      ))}
    </nav>
  );
}

type TileProps = { prototype: Prototype; frame: Bounds; name: string; isShown: boolean; onShow: () => void };

function Tile({ prototype, frame, name, isShown, onShow }: TileProps): ReactNode {
  const { plan, pieces, isFurnished, coats, surfaces } = prototype;
  return (
    <button type="button" aria-pressed={isShown} onClick={onShow}>
      <span>
        <PlanDrawing plan={plan} frame={frame} pieces={isFurnished ? pieces : []} coats={coats} surfaces={surfaces} />
      </span>
      {name}
    </button>
  );
}
