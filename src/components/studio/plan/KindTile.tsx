import Image from "next/image";
import type { ReactNode } from "react";

import { PICTURE_SIZE } from "../../../lib/plan/furniture/picture-of.ts";
import { useTileDrag } from "./use-tile-drag.ts";

type KindTileProps = {
  name: string;
  picture: string;
  isChosen: boolean;
  onChoose: () => void;
  onDrag: () => void;
};

export function KindTile({ name, picture, isChosen, onChoose, onDrag }: KindTileProps): ReactNode {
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
        src={picture}
        width={PICTURE_SIZE.width}
        height={PICTURE_SIZE.height}
        alt=""
        draggable={false}
        loading="lazy"
      />
      <strong>{name}</strong>
    </button>
  );
}
