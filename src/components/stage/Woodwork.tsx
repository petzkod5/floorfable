import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import type { ReactNode } from "react";

import type { Wall } from "../../lib/plan/model.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import { Touchable } from "./edit/Touchable.tsx";
import type { Aiming } from "./edit/use-aiming.ts";
import { MeasuredMaterial } from "./indoor-light/measured-material.ts";
import type { RiseRef } from "./rise.ts";
import { drawRisen } from "./rising-walls.ts";
import { joinWoodwork, paintWoodwork, woodworkAt } from "./woodwork-geometry.ts";
import type { WoodenPart } from "./woodwork-geometry.ts";

type WoodworkProps = { walls: Wall[]; parts: WoodenPart[]; rise: RiseRef; coats: Coat[]; aiming: Aiming };

const SATIN = 0.45;

export function Woodwork({ walls, parts, rise, coats, aiming }: WoodworkProps): ReactNode {
  return parts.length > 0 && <JoinedWoodwork walls={walls} parts={parts} rise={rise} coats={coats} aiming={aiming} />;
}

function JoinedWoodwork({ walls, parts, rise, coats, aiming }: WoodworkProps): ReactNode {
  const { shape, draw } = useMemo(() => joinWoodwork(walls, parts), [walls, parts]);
  const material = useMemo(() => createPaintedWood(), []);
  const { preview, pointAt } = aiming;
  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    paintWoodwork(shape, parts, coats, preview);
    invalidate();
  }, [shape, parts, coats, preview]);
  useFrame(() => draw(rise.current.seconds));
  return (
    <>
      <mesh geometry={shape} material={material} castShadow receiveShadow />
      {pointAt && (
        <Touchable
          geometry={shape}
          pointAt={pointAt}
          find={({ faceIndex }) => (typeof faceIndex === "number" ? woodworkAt(parts, faceIndex) : null)}
        />
      )}
    </>
  );
}

function createPaintedWood(): MeasuredMaterial {
  const wood = new MeasuredMaterial();
  wood.setValues({ roughness: SATIN, vertexColors: true });
  drawRisen(wood);
  return wood;
}
