import { invalidate } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { Mesh } from "three";

import type { ComingPieces } from "./coming-piece.ts";
import { furnitureShape } from "./furniture-models.ts";
import type { FurnitureModels } from "./furniture-models.ts";

type ComingFurnitureProps = { models: FurnitureModels; floor: number; coming: ComingPieces };

const UNTURNED = { at: { x: 0, z: 0 }, angle: 0 };

export const ComingFurniture = memo<ComingFurnitureProps>(ComingFurnitureView);

function ComingFurnitureView({ models, floor, coming }: ComingFurnitureProps): ReactNode {
  const mesh = useRef<Mesh>(null);
  const piece = useSyncExternalStore(coming.subscribe, () => {
    const now = coming.get();
    return now?.floor === floor ? now.piece : null;
  });
  const shape = useMemo(() => furnitureShape(piece ? [{ ...piece, ...UNTURNED }] : [], models), [piece, models]);

  useEffect(() => () => shape.dispose(), [shape]);

  useLayoutEffect(() => {
    const follow = (): void => {
      const now = coming.get();
      const isHere = now?.floor === floor;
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
    <mesh ref={mesh} geometry={shape} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.9} />
    </mesh>
  );
}
