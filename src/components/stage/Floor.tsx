import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { ShapeGeometry } from "three";
import type { Material } from "three";

import type { Spot } from "../../lib/plan/geometry.ts";
import type { Triple } from "./indoor-light/chart.ts";
import { allTriangles, patchOver, setPatches } from "./indoor-light/patches.ts";
import { shapeOf } from "./use-room-shape.ts";
import { useSameContent } from "./use-same-content.ts";

type FloorProps = { outlines: Spot[][]; material: Material };

const UPWARDS: Triple = [0, 0, -1];

export function Floor({ outlines, material }: FloorProps): ReactNode {
  const kept = useSameContent(outlines);
  const geometry = useMemo(() => {
    const shape = new ShapeGeometry(kept.map((outline) => shapeOf(outline)));
    return setPatches(shape, [patchOver(UPWARDS, allTriangles(shape))]);
  }, [kept]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh rotation-x={Math.PI / 2} geometry={geometry} material={material} receiveShadow />;
}
