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
import { framedWindows, frameAt, frameWindows, paintFrames } from "./window-frame-geometry.ts";
import type { FramedWindow } from "./window-frame-geometry.ts";

type WindowFramesProps = { walls: Wall[]; storey: number; rise: RiseRef; coats: Coat[]; aiming: Aiming };
type FramesProps = Omit<WindowFramesProps, "storey"> & { windows: FramedWindow[] };

const SATIN = 0.45;

export function WindowFrames({ walls, storey, rise, coats, aiming }: WindowFramesProps): ReactNode {
  const windows = useMemo(() => framedWindows(walls, storey), [walls, storey]);
  return windows.length > 0 && <Frames walls={walls} windows={windows} rise={rise} coats={coats} aiming={aiming} />;
}

function Frames({ walls, windows, rise, coats, aiming }: FramesProps): ReactNode {
  const { shape, draw } = useMemo(() => frameWindows(walls, windows), [walls, windows]);
  const material = useMemo(() => createPaintedWood(), []);
  const { preview, pointAt } = aiming;
  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    paintFrames(shape, windows, coats, preview);
    invalidate();
  }, [shape, windows, coats, preview]);
  useFrame(() => draw(rise.current.seconds));
  return (
    <>
      <mesh geometry={shape} material={material} castShadow receiveShadow />
      {pointAt && (
        <Touchable
          geometry={shape}
          pointAt={pointAt}
          find={({ faceIndex }) => (typeof faceIndex === "number" ? frameAt(windows, faceIndex) : null)}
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
