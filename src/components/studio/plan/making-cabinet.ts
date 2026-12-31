import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { fitBuiltIns } from "../../../lib/plan/furniture/built-ins.ts";
import type { BuiltIns, WantedBuiltIns } from "../../../lib/plan/furniture/built-ins.ts";
import type { Cabinet } from "../../../lib/plan/furniture/cabinets.ts";
import { newCabinetPiece } from "../../../lib/plan/furniture/new-piece.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Tile } from "./KindForm.tsx";
import type { Adding } from "./use-adding.ts";

export type FittedPiecesProps = { units: Units; coming: ArrangedPiece | null; adding: Adding };
export type CabinetKind = { name: string; picture: string; isChosen: boolean; cabinet: Cabinet };
export type CabinetChange = Partial<Omit<Cabinet, keyof BuiltIns>> & WantedBuiltIns;
type Choice = { chosen: Cabinet; onChoose: (cabinet: Cabinet) => void };
type CabinetMaking = {
  cabinet: Cabinet;
  change: (changed: CabinetChange) => void;
  tileOf: (kind: CabinetKind) => Tile;
};

export function makingCabinet(
  { coming, adding }: Pick<FittedPiecesProps, "coming" | "adding">,
  { chosen, onChoose }: Choice,
): CabinetMaking {
  const { swapping, cabinetStyle, onPick } = adding;
  const cabinet = fitBuiltIns(swapping ? chosen : { ...chosen, style: cabinetStyle.last });

  function dragOut({ type, size, bottom }: Cabinet): void {
    const next = { ...cabinet, type, size, bottom };
    onChoose(next);
    if (!swapping) {
      onPick(newCabinetPiece(next), true);
    }
  }

  function change(changed: CabinetChange): void {
    const next = fitBuiltIns({ ...cabinet, ...changed });
    onChoose(next);
    if (next.style !== cabinet.style) {
      cabinetStyle.remember(next.style);
    }
    if (isFitted(coming)) {
      onPick(newCabinetPiece(next), true);
    }
  }

  return {
    cabinet,
    change,
    tileOf: ({ cabinet: { type, size, bottom }, ...kind }) => ({
      ...kind,
      onChoose: () => change({ type, size, bottom }),
      onDrag: () => dragOut({ ...cabinet, type, size, bottom }),
    }),
  };
}

export function isFitted(coming: ArrangedPiece | null): boolean {
  return coming?.kind === "cabinet" || coming?.kind === "fitted-shower";
}
