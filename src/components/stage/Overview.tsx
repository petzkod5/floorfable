import { OrbitControls } from "@react-three/drei";
import { invalidate, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { ComponentRef, ReactNode } from "react";
import { PerspectiveCamera, Vector3 } from "three";

import type { Direction } from "./seen-from.ts";
import { useSeenMoves } from "./use-seen-moves.ts";

export type Extent = { width: number; depth: number; height: number };
type OverviewProps = { extent: Extent; size: number; seenFrom: Direction };

const LOOK_AT_SHARE = 0.4;

export function Overview({ extent, size, seenFrom }: OverviewProps): ReactNode {
  const { camera, size: view, gl } = useThree();
  const placed = useRef(false);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { start, end } = useSeenMoves(controls);

  useEffect(() => {
    const aspect = aspectOf(gl.domElement.parentElement);
    if (placed.current || view.width === 0 || aspect === null || !(camera instanceof PerspectiveCamera)) {
      return;
    }
    placed.current = true;
    const target = new Vector3(0, extent.height * LOOK_AT_SHARE, 0);
    const distance = distanceToFit(extent, camera.fov, aspect);
    camera.position
      .set(...seenFrom)
      .multiplyScalar(distance)
      .add(target);
    camera.lookAt(target);
    controls.current?.target.copy(target);
    invalidate();
  }, [camera, gl, view, extent, seenFrom]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      maxPolarAngle={Math.PI / 2.1}
      minDistance={2}
      maxDistance={size * 5}
      onStart={start}
      onEnd={end}
    />
  );
}

function aspectOf(frame: HTMLElement | null): number | null {
  return frame && frame.clientHeight > 0 ? frame.clientWidth / frame.clientHeight : null;
}

function distanceToFit({ width, depth, height }: Extent, fov: number, aspect: number): number {
  const halfHeight = Math.tan((fov * Math.PI) / 360);
  const reach = Math.max(depth * 0.7 + height * 0.3, ((width + height * 0.5) * 0.7) / aspect) + 1;
  return reach / halfHeight;
}
