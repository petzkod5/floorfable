import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { ShapeGeometry } from "three";
import type { Material } from "three";

import type { Spot } from "../../lib/plan/geometry.ts";
import type { Room } from "../../lib/plan/model.ts";
import type { Triple } from "./indoor-light/chart.ts";
import { allTriangles, patchOver, setPatches } from "./indoor-light/patches.ts";
import { useRoomShape } from "./use-room-shape.ts";

type FloorProps = { room: Room; material: Material; holes?: Spot[][] };

const UPWARDS: Triple = [0, 0, -1];

export function Floor({ room, material, holes }: FloorProps): ReactNode {
  const shapes = useRoomShape(room.corners, holes);
  const geometry = useMemo(() => {
    const shape = new ShapeGeometry(shapes);
    return setPatches(shape, [patchOver(UPWARDS, allTriangles(shape))]);
  }, [shapes]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh rotation-x={Math.PI / 2} geometry={geometry} material={material} receiveShadow />;
}
