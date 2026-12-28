import Image from "next/image";
import { useRef } from "react";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { CABINET_TYPES, CABINETS, FIRST_CABINET, refit, sizeFor } from "../../../lib/plan/furniture/cabinets.ts";
import type { Cabinet, CabinetType } from "../../../lib/plan/furniture/cabinets.ts";
import { newCabinetPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { PICTURE_SIZE, pictureOfCabinet } from "../../../lib/plan/furniture/picture-of.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { CabinetLooks } from "../../cabinets/CabinetLooks.tsx";
import { CabinetSizes } from "../../cabinets/CabinetSizes.tsx";
import { isPointed } from "../../keys.ts";
import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import type { Adding } from "./use-adding.ts";
import { useTileDrag } from "./use-tile-drag.ts";

type CabinetPiecesProps = { units: Units; coming: ArrangedPiece | null; adding: Adding };

export function CabinetPieces({ units, coming, adding }: CabinetPiecesProps): ReactNode {
  const { swapping, browsing, cabinetStyle, onPick } = adding;
  const box = useRef<HTMLDivElement>(null);
  useBorrowedFocus(box, swapping !== null);
  const chosen = browsing.now.cabinet ?? FIRST_CABINET;
  const cabinet = swapping ? chosen : { ...chosen, style: cabinetStyle.last };

  function dragOut(type: CabinetType): void {
    const next = refit(cabinet, type, sizeFor(type, cabinet.size));
    browsing.change({ cabinet: next });
    if (!swapping) {
      onPick(newCabinetPiece(next), true);
    }
  }

  function change(changed: Partial<Cabinet>): void {
    const next = { ...cabinet, ...changed };
    browsing.change({ cabinet: next });
    if (next.style !== cabinet.style) {
      cabinetStyle.remember(next.style);
    }
    if (coming?.kind === "cabinet") {
      onPick(newCabinetPiece(next), true);
    }
  }

  return (
    <div ref={box} className="cabinets" tabIndex={-1}>
      <ul className="piece-tiles" aria-label="Kinds of cabinets">
        {CABINET_TYPES.map((type) => (
          <li key={type}>
            <CabinetTile
              type={type}
              isChosen={type === cabinet.type}
              onChoose={() => change(refit(cabinet, type, sizeFor(type, cabinet.size)))}
              onDrag={() => dragOut(type)}
            />
          </li>
        ))}
      </ul>
      <CabinetSizes cabinet={cabinet} units={units} onChange={change} />
      <CabinetLooks
        cabinet={cabinet}
        onChange={({ hinge, style }) =>
          change({ hinge: hinge ?? cabinet.hinge, style: style ? { ...cabinet.style, ...style } : cabinet.style })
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

type CabinetTileProps = { type: CabinetType; isChosen: boolean; onChoose: () => void; onDrag: () => void };

function CabinetTile({ type, isChosen, onChoose, onDrag }: CabinetTileProps): ReactNode {
  const { onPointerDown, onPointerMove, onPointerLeave, onPointerUp } = useTileDrag(onDrag);
  return (
    <button
      type="button"
      className="piece-tile"
      aria-pressed={isChosen}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerUp={onPointerUp}
      onClick={onChoose}
    >
      <Image
        src={pictureOfCabinet(type)}
        width={PICTURE_SIZE.width}
        height={PICTURE_SIZE.height}
        alt=""
        draggable={false}
        loading="lazy"
      />
      <strong>{CABINETS[type].name}</strong>
    </button>
  );
}
