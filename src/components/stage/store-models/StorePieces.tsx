import { invalidate } from "@react-three/fiber";
import { memo, useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import type { Group } from "three";

import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { FurnitureModels } from "../furniture-models.ts";
import { MeasuredMaterial } from "../indoor-light/measured-material.ts";
import { bottomOfShade } from "../lamps.ts";
import type { PieceMoves } from "../piece-moves.ts";
import { productShape } from "../product-shape.ts";
import type { RiseRef } from "../rise.ts";
import { useRise } from "../use-rise.ts";
import { boxAroundEach } from "./light-boxes.ts";
import type { LightBoxes } from "./light-boxes.ts";
import type { StoreModels } from "./store-model.ts";
import { StorePiece } from "./store-piece.ts";

type Furnishing = { pieces: ShownPiece[]; models: FurnitureModels; own: StoreModels };
type StorePiecesProps = Furnishing & { rise: RiseRef; floor: number | undefined; moves: PieceMoves | undefined };
type Placed = { index: number; thing: StorePiece };

const NEVER_DRAWN = new MeasuredMaterial();

export const StorePieces = memo<StorePiecesProps>(StorePiecesView);

function StorePiecesView({ pieces, models, own, rise, floor, moves }: StorePiecesProps): ReactNode {
  const all = useRise<Group>(rise);
  const boxes = useMemo(() => boxAroundEach(pieces), [pieces]);
  const placed = useMemo(() => placeEach({ pieces, models, own }, boxes), [pieces, models, own, boxes]);

  useEffect(() => () => boxes.shape.dispose(), [boxes]);
  useEffect(
    () =>
      moves?.subscribe((move) => {
        const moved = move.floor === floor ? placed.find(({ index }) => index === move.index) : undefined;
        moved?.thing.moveTo(move, move.isHidden);
        invalidate();
      }),
    [moves, floor, placed],
  );

  return (
    <>
      {boxes.boxOf.size > 0 && <mesh geometry={boxes.shape} material={NEVER_DRAWN} visible={false} />}
      <group ref={all}>
        {placed.map(({ index, thing }) => (
          <primitive key={index} object={thing} />
        ))}
      </group>
    </>
  );
}

function placeEach({ pieces, models, own }: Furnishing, boxes: LightBoxes): Placed[] {
  return pieces.flatMap((piece, index) => {
    const model = piece.type === "product" ? own.get(piece.productId) : undefined;
    const box = boxes.boxOf.get(piece);
    if (piece.type !== "product" || !model || box === undefined) {
      return [];
    }
    const thing = new StorePiece(model, piece, { boxes, box });
    const bottom = bottomOfShade(productShape(piece, models));
    if (bottom !== null) {
      thing.glowFrom(bottom);
    }
    return [{ index, thing }];
  });
}
