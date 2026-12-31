import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { ApplianceFinish } from "../../../lib/plan/furniture/appliances.ts";
import { FIRST_COOKTOP_SIZE, FIRST_OVEN_SIZE } from "../../../lib/plan/furniture/built-ins.ts";
import type { BuiltIns } from "../../../lib/plan/furniture/built-ins.ts";
import { FIRST_CABINET, FIRST_STYLE } from "../../../lib/plan/furniture/cabinets.ts";
import type { Cabinet } from "../../../lib/plan/furniture/cabinets.ts";
import { newCabinetPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { pictureOfCabinet, pictureOfCooktop } from "../../../lib/plan/furniture/picture-of.ts";
import { KindTile } from "./KindTile.tsx";
import type { Adding } from "./use-adding.ts";

type Kind = { name: string; picture: string; cabinet: Pick<Cabinet, "type" | "size"> & BuiltIns };
type BuiltInKindsProps = { finish: ApplianceFinish; coming: ArrangedPiece | null; adding: Adding };

const KINDS: Kind[] = [
  {
    name: "Wall oven",
    picture: pictureOfCabinet("oven"),
    cabinet: { type: "oven", size: FIRST_OVEN_SIZE, ovens: "oven-and-microwave" },
  },
  {
    name: "Cooktop",
    picture: pictureOfCooktop(),
    cabinet: { type: "base", size: FIRST_COOKTOP_SIZE, cooktop: "gas" },
  },
];

export function BuiltInKinds({ finish, coming, adding }: BuiltInKindsProps): ReactNode {
  const { swapping, browsing, cabinetStyle, onPick } = adding;
  const { last } = cabinetStyle;

  function goTo({ cabinet }: Kind, isInHand: boolean): void {
    const countertop = last.countertop ?? (cabinet.cooktop ? FIRST_STYLE.countertop : null);
    const next = { ...FIRST_CABINET, ...cabinet, finish, style: { ...last, countertop } };
    cabinetStyle.remember(next.style);
    browsing.change({ source: "cabinets", cabinet: next });
    if (isInHand) {
      onPick(newCabinetPiece(next), true);
    }
  }

  return (
    <>
      <p className="built-in-kinds">Built into cabinets</p>
      <ul className="piece-tiles" aria-label="Built into cabinets">
        {KINDS.map((kind) => (
          <li key={kind.name}>
            <KindTile
              name={kind.name}
              picture={kind.picture}
              isChosen={false}
              onChoose={() => goTo(kind, coming?.kind === "appliance")}
              onDrag={() => goTo(kind, swapping === null)}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
