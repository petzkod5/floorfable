import Image from "next/image";
import type { ReactNode } from "react";

import { FURNITURE } from "../../../lib/plan/furniture/catalog.ts";
import type { FurnitureType } from "../../../lib/plan/furniture/catalog.ts";
import { nameOfType } from "../../../lib/plan/furniture/describe-arranging.ts";
import { PICTURE_SIZE, pictureOf } from "../../../lib/plan/furniture/picture-of.ts";
import { formatSides } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { isPointed } from "../../keys.ts";
import { useTileDrag } from "./use-tile-drag.ts";

type PieceTileProps = {
  type: FurnitureType;
  units: Units;
  isInHand: boolean;
  onPoint: () => void;
  onPick: (isPointed: boolean) => void;
};

export function PieceTile({ type, units, isInHand, onPoint, onPick }: PieceTileProps): ReactNode {
  const { width, depth } = FURNITURE[type];
  const { onPointerDown, onPointerMove, onPointerLeave, onPointerUp } = useTileDrag(() => onPick(true));
  return (
    <button
      type="button"
      className="piece-tile"
      aria-current={isInHand}
      onPointerEnter={onPoint}
      onFocus={onPoint}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerUp={onPointerUp}
      onClick={({ nativeEvent }) => onPick(isPointed(nativeEvent))}
    >
      <Image
        src={pictureOf(type)}
        width={PICTURE_SIZE.width}
        height={PICTURE_SIZE.height}
        alt=""
        draggable={false}
        loading="lazy"
      />
      <strong>{nameOfType(type)}</strong>
      <span>{formatSides({ width, depth }, units)}</span>
    </button>
  );
}
