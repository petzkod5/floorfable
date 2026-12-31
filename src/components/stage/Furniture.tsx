import { invalidate, useThree } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";
import type { BufferGeometry, Mesh } from "three";

import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { FurnitureMaterial } from "./furniture-material.ts";
import { furnitureShape, movePiece, withoutPieces } from "./furniture-models.ts";
import type { FurnitureModels } from "./furniture-models.ts";
import { replaceLamps } from "./lamps.ts";
import type { PieceMoves } from "./piece-moves.ts";
import { redrawShadows } from "./redraw-shadows.ts";
import type { FurnitureRelief } from "./relief/furniture-relief.ts";
import type { RiseRef } from "./rise.ts";
import { ShowerGlasses } from "./showers/ShowerGlasses.tsx";
import { ownLamps } from "./store-models/shades/own-lamps.ts";
import type { StoreModels } from "./store-models/store-model.ts";
import { StorePieces } from "./store-models/StorePieces.tsx";
import { useRise } from "./use-rise.ts";

type Furnishing = { pieces: ShownPiece[]; models: FurnitureModels; own: StoreModels };
type FurnitureProps = Furnishing & {
  relief: FurnitureRelief | null;
  rise: RiseRef;
  floor?: number;
  moves?: PieceMoves;
};

export const Furniture = memo<FurnitureProps>(FurnitureView);

function FurnitureView({ pieces, models, own, relief, rise, floor, moves }: FurnitureProps): ReactNode {
  const scene = useThree((state) => state.scene);
  const shape = useMemo(() => furnitureShape(pieces, models), [pieces, models]);
  const drawn = useMemo(() => leaveOutOwn(shape, { pieces, models, own }), [shape, pieces, models, own]);
  const material = useMemo(() => new FurnitureMaterial(relief), [relief]);
  const mesh = useRise<Mesh>(rise);

  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(() => () => drawn.dispose(), [drawn]);
  useEffect(() => () => material.dispose(), [material]);

  useLayoutEffect(() => {
    moves?.coming.takeOver();
    redrawShadows(scene);
    return () => redrawShadows(scene);
  });

  useEffect(
    () =>
      moves?.subscribe((move) => {
        if (move.floor === floor) {
          movePiece(shape, { pieces, models }, move);
          if (drawn !== shape && !hasOwn(pieces[move.index], own)) {
            movePiece(drawn, { pieces, models }, move);
          }
          invalidate();
        }
        if (move.floor === floor && move.isHidden !== undefined) {
          redrawShadows(scene);
        }
      }),
    [moves, floor, shape, drawn, pieces, models, own, scene],
  );

  return (
    pieces.length > 0 && (
      <>
        <mesh ref={mesh} geometry={drawn} material={material} castShadow receiveShadow />
        {drawn !== shape && <mesh geometry={shape} material={material} visible={false} />}
        <StorePieces pieces={pieces} own={own} rise={rise} floor={floor} moves={moves} />
        <ShowerGlasses pieces={pieces} rise={rise} floor={floor} moves={moves} />
      </>
    )
  );
}

function leaveOutOwn(shape: BufferGeometry, { own, ...furnishing }: Furnishing): BufferGeometry {
  const isLeftOut = (piece: ShownPiece): boolean => hasOwn(piece, own);
  replaceLamps(shape, ownLamps(furnishing.pieces, own));
  return furnishing.pieces.some(isLeftOut) ? withoutPieces(shape, furnishing, isLeftOut) : shape;
}

function hasOwn(piece: ShownPiece | undefined, own: StoreModels): boolean {
  return piece?.type === "product" && own.has(piece.productId);
}
