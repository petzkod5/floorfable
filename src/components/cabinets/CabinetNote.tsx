import type { ReactNode } from "react";

import type { CabinetPiece } from "../../lib/arrangement.ts";
import type { Level } from "../../lib/house/level.ts";
import { placeOf } from "../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../lib/plan/furniture/arrange.ts";
import type { Cabinet, CabinetLook } from "../../lib/plan/furniture/cabinets.ts";
import { canHaveCountertop } from "../../lib/plan/furniture/countertops.ts";
import { asSentence, nameOf } from "../../lib/plan/furniture/describe-arranging.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import { pixelAt } from "../stage/plan/plan-scale.ts";
import type { PlanScale } from "../stage/plan/plan-scale.ts";
import { CabinetLooks } from "./CabinetLooks.tsx";
import { cabinetsInRoomOf } from "./cabinets-in-room.ts";
import { CabinetSizes } from "./CabinetSizes.tsx";

type CabinetNoteProps = { piece: CabinetPiece; on: OnPlan; arranging: Arranging };
type OnPlan = { level: Level; floor: FloorToArrange; scale: PlanScale };

export function CabinetNote({ piece, on, arranging }: CabinetNoteProps): ReactNode {
  const { units, onArrange, onSay } = arranging;
  const { id, type, style } = piece;
  const { level, floor, scale } = on;
  const isOnRight = pixelAt(scale, placeOf(piece, floor).at).x < scale.width / 2;
  const name = nameOf(piece, units);

  function changeSize({ size, bottom }: Cabinet): void {
    onArrange({ kind: "swap", id, piece: { ...piece, size, bottom } });
  }

  function changeLook(look: CabinetLook): void {
    onArrange({ kind: "restyle", ids: [id], look });
  }

  function useForAll(): void {
    const { countertop, ...fronts } = style;
    const shared = canHaveCountertop(type) ? { ...fronts, countertop } : fronts;
    const others = cabinetsInRoomOf(piece, level, floor).filter(
      (other) => JSON.stringify(other.style) !== JSON.stringify({ ...other.style, ...shared }),
    );
    if (others.length === 0) {
      onSay("All cabinets in this room have this style already");
    } else if (onArrange({ kind: "restyle", ids: others.map((other) => other.id), look: { style: shared } })) {
      onSay(`Changed ${others.length === 1 ? "1 cabinet" : `${others.length} cabinets`} in this room`);
    }
  }

  return (
    <div
      className={isOnRight ? "panel cabinet-note on-right" : "panel cabinet-note"}
      role="group"
      aria-label={`Size and style of the ${name}`}
    >
      <strong>{asSentence(name)}</strong>
      <CabinetSizes cabinet={piece} units={units} onChange={changeSize} />
      <CabinetLooks cabinet={piece} onChange={changeLook} />
      <button type="button" className="quiet" onClick={useForAll}>
        Use for all cabinets in this room
      </button>
    </div>
  );
}
