import type { ReactNode } from "react";

import type { AppliancePiece } from "../../lib/arrangement.ts";
import type { ApplianceLook, ApplianceSizing } from "../../lib/plan/furniture/appliances.ts";
import { countertopRun } from "../../lib/plan/furniture/countertop-run.ts";
import { LookNote } from "../cabinets/LookNote.tsx";
import type { OnPlan } from "../cabinets/LookNote.tsx";
import type { Arranging } from "../stage/plan/arranging.ts";
import { ApplianceLooks } from "./ApplianceLooks.tsx";
import { ApplianceSizes } from "./ApplianceSizes.tsx";
import { FinishForRoom } from "./FinishForRoom.tsx";

type ApplianceNoteProps = { piece: AppliancePiece; on: OnPlan; arranging: Arranging };

export function ApplianceNote({ piece, on, arranging }: ApplianceNoteProps): ReactNode {
  const { units, onArrange } = arranging;
  const { id } = piece;

  function changeSize(changed: ApplianceSizing): void {
    onArrange({ kind: "swap", id, piece: { ...piece, ...changed } });
  }

  function changeLook({ backsplash, ...look }: ApplianceLook): void {
    if (backsplash === undefined) {
      onArrange({ kind: "refinish", ids: [id], look });
    } else {
      onArrange({ kind: "restyle", ids: countertopRun(piece, on.floor, on.level.placed.walls), look: { backsplash } });
    }
  }

  return (
    <LookNote piece={piece} on={on} units={units}>
      <ApplianceSizes appliance={piece} units={units} onChange={changeSize} />
      <ApplianceLooks appliance={piece} onChange={changeLook} />
      <FinishForRoom piece={piece} finish={piece.finish} on={on} arranging={arranging} />
    </LookNote>
  );
}
