import { invalidate } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { Mesh } from "three";

import type { ComingPiece, ComingPieces } from "./coming-piece.ts";
import { furnitureShape } from "./furniture-models.ts";
import type { FurnitureModels } from "./furniture-models.ts";
import { withoutPatches } from "./indoor-light/patches.ts";
import { useMeasuredMaterial } from "./indoor-light/use-measured-material.ts";

type ComingFurnitureProps = { models: FurnitureModels; floor: number; coming: ComingPieces };

const UNTURNED = { at: { x: 0, z: 0 }, angle: 0 };

export const ComingFurniture = memo<ComingFurnitureProps>(ComingFurnitureView);

function ComingFurnitureView({ models, floor, coming }: ComingFurnitureProps): ReactNode {
  const mesh = useRef<Mesh>(null);
  const piece = useSyncExternalStore(coming.subscribe, () => {
    const now = coming.get();
    return isOn(floor, now) ? now.piece : null;
  });
  const shape = useMemo(
    () => withoutPatches(furnitureShape(piece ? [{ ...piece, ...UNTURNED }] : [], models)),
    [piece, models],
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

  return <mesh ref={mesh} geometry={shape} material={material} receiveShadow />;
}

function isOn(floor: number, now: ComingPiece | null): now is ComingPiece {
  return now?.floor === floor && now.verdict === null;
}
