import { invalidate } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { BufferGeometry } from "three";
import type { Mesh } from "three";

import type { ComingPiece, ComingPieces } from "./coming-piece.ts";
import type { FurnitureModels } from "./furniture-models.ts";
import { useMeasuredMaterial } from "./indoor-light/use-measured-material.ts";
import { GlassInHand } from "./showers/GlassInHand.tsx";
import { shapeInHand } from "./store-models/shape-in-hand.ts";
import type { StoreModels } from "./store-models/store-model.ts";

type ComingFurnitureProps = { models: FurnitureModels; own: StoreModels; floor: number; coming: ComingPieces };

export const ComingFurniture = memo<ComingFurnitureProps>(ComingFurnitureView);

function ComingFurnitureView({ models, own, floor, coming }: ComingFurnitureProps): ReactNode {
  const mesh = useRef<Mesh>(null);
  const piece = useSyncExternalStore(coming.subscribe, () => {
    const now = coming.get();
    return isOn(floor, now) ? now.piece : null;
  });
  const shape = useMemo(
    () => (piece ? shapeInHand(piece, { models, own }) : new BufferGeometry()),
    [piece, models, own],
  );
  const material = useMeasuredMaterial({ vertexColors: true, roughness: 0.9 });

  useEffect(() => () => shape.dispose(), [shape]);

  useLayoutEffect(() => {
    const follow = (): void => {
      const now = coming.get();
      const isHere = isOn(floor, now);
      if (mesh.current) {
        mesh.current.visible = isHere;
      }
      if (isHere) {
        const { at, angle } = now.place;
        mesh.current?.position.set(at.x, 0, at.z);
        mesh.current?.rotation.set(0, angle, 0);
      }
      invalidate();
    };
    follow();
    return coming.subscribe(follow);
  }, [coming, floor]);

  return (
    <mesh ref={mesh} geometry={shape} material={material} receiveShadow>
      <GlassInHand piece={piece} />
    </mesh>
  );
}

function isOn(floor: number, now: ComingPiece | null): now is ComingPiece {
  return now?.floor === floor && now.verdict === null;
}
