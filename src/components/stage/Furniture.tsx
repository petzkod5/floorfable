import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import type { Mesh } from "three";

import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { drawnHeight, lowestRise } from "../../lib/plan/rise.ts";
import { FurnitureMaterial } from "./furniture-material.ts";
import { furnitureShape, movePiece } from "./furniture-models.ts";
import type { FurnitureModels } from "./furniture-models.ts";
import type { PieceMoves } from "./piece-moves.ts";
import { redrawShadows } from "./redraw-shadows.ts";
import type { FurnitureRelief } from "./relief/furniture-relief.ts";
import type { RiseRef } from "./rise.ts";

type FurnitureProps = {
  pieces: ShownPiece[];
  models: FurnitureModels;
  relief: FurnitureRelief | null;
  rise: RiseRef;
  floor?: number;
  moves?: PieceMoves;
};

export const Furniture = memo<FurnitureProps>(FurnitureView);

function FurnitureView({ pieces, models, relief, rise, floor, moves }: FurnitureProps): ReactNode {
  const scene = useThree((state) => state.scene);
  const shape = useMemo(() => furnitureShape(pieces, models), [pieces, models]);
  const material = useMemo(() => new FurnitureMaterial(relief), [relief]);
  const mesh = useRef<Mesh>(null);

  useEffect(() => () => shape.dispose(), [shape]);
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
          invalidate();
        }
        if (move.floor === floor && move.isHidden !== undefined) {
          redrawShadows(scene);
        }
      }),
    [moves, floor, shape, pieces, models, scene],
  );

  useFrame(() => {
    const share = lowestRise(rise.current.seconds);
    if (mesh.current) {
      mesh.current.visible = share > 0;
      mesh.current.scale.setY(drawnHeight(share));
    }
  });

  return pieces.length > 0 && <mesh ref={mesh} geometry={shape} material={material} castShadow receiveShadow />;
}
