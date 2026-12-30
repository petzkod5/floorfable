import { useRef } from "react";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { fitBuiltIns } from "../../../lib/plan/furniture/built-ins.ts";
import type { BuiltIns, WantedBuiltIns } from "../../../lib/plan/furniture/built-ins.ts";
import type { Cabinet } from "../../../lib/plan/furniture/cabinets.ts";
import { newCabinetPiece } from "../../../lib/plan/furniture/new-piece.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { CabinetLooks } from "../../cabinets/CabinetLooks.tsx";
import { CabinetSizes } from "../../cabinets/CabinetSizes.tsx";
import { isPointed } from "../../keys.ts";
import { useBorrowedFocus, useLostFocus } from "../../use-borrowed-focus.ts";
import { KindTile } from "./KindTile.tsx";
import type { Adding } from "./use-adding.ts";

export type CabinetPiecesProps = { units: Units; coming: ArrangedPiece | null; adding: Adding };
type Kind = { name: string; picture: string; isChosen: boolean; cabinet: Cabinet };
type CabinetFormProps = CabinetPiecesProps & {
  label: string;
  kinds: Kind[];
  chosen: Cabinet;
  onChoose: (cabinet: Cabinet) => void;
};

export function CabinetForm(props: CabinetFormProps): ReactNode {
  const { units, coming, adding, label, kinds, chosen, onChoose } = props;
  const { swapping, cabinetStyle, onPick } = adding;
  const box = useRef<HTMLDivElement>(null);
  useBorrowedFocus(box, swapping !== null);
  useLostFocus(box);
  const cabinet = fitBuiltIns(swapping ? chosen : { ...chosen, style: cabinetStyle.last });

  function dragOut({ type, size, bottom }: Cabinet): void {
    const next = { ...cabinet, type, size, bottom };
    onChoose(next);
    if (!swapping) {
      onPick(newCabinetPiece(next), true);
    }
  }

  function change(changed: Partial<Omit<Cabinet, keyof BuiltIns>> & WantedBuiltIns): void {
    const next = fitBuiltIns({ ...cabinet, ...changed });
    onChoose(next);
    if (next.style !== cabinet.style) {
      cabinetStyle.remember(next.style);
    }
    if (coming?.kind === "cabinet") {
      onPick(newCabinetPiece(next), true);
    }
  }

  return (
    <div ref={box} className="cabinets" tabIndex={-1}>
      <ul className="piece-tiles" aria-label={label}>
        {kinds.map(({ name, picture, isChosen, cabinet: { type, size, bottom } }) => (
          <li key={name}>
            <KindTile
              name={name}
              picture={picture}
              isChosen={isChosen}
              onChoose={() => change({ type, size, bottom })}
              onDrag={() => dragOut({ ...cabinet, type, size, bottom })}
            />
          </li>
        ))}
      </ul>
      <CabinetSizes cabinet={cabinet} units={units} onChange={change} />
      <CabinetLooks
        cabinet={cabinet}
        onChange={({ hinge, style, ...builtIns }) =>
          change({
            ...builtIns,
            hinge: hinge ?? cabinet.hinge,
            style: style ? { ...cabinet.style, ...style } : cabinet.style,
          })
        }
      />
      <button
        type="button"
        className="primary"
        onClick={({ nativeEvent }) => onPick(newCabinetPiece(cabinet), isPointed(nativeEvent))}
      >
        {swapping ? "Swap it in" : "Place it"}
      </button>
    </div>
  );
}
