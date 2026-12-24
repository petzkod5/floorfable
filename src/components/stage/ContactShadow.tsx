import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import type { CanvasTexture } from "three";

import type { Level } from "../../lib/house/level.ts";
import { boundsOf } from "../../lib/plan/geometry.ts";
import type { Spot } from "../../lib/plan/geometry.ts";
import type { Slab } from "../../lib/plan/roof.ts";
import { createCanvasTexture } from "./canvas-texture.ts";
import { GROUND_SHADOWS_FIRST } from "./draw-order.ts";
import { CONTACT_SHADOW } from "./photo/scene-parts.ts";
import { useRoomShape } from "./use-room-shape.ts";

type ContactShadowProps = { level: Level; holes: Spot[][] };
type Frame = { left: number; top: number; side: number };

const TO_OUTER_FACE = 0.15;
const SOFTNESS = 0.5;
const SPREAD = SOFTNESS * 4;
const STRENGTH = 0.6;

export function ContactShadow({ level, holes }: ContactShadowProps): ReactNode {
  const { slabs, frame } = useMemo(() => footprintOf(level), [level]);
  const texture = useMemo(() => shadowTexture(slabs, frame), [slabs, frame]);
  useEffect(() => () => texture.dispose(), [texture]);
  const shapes = useRoomShape(
    useMemo(() => cornersOf(frame), [frame]),
    holes,
  );
  return (
    <mesh name={CONTACT_SHADOW} renderOrder={GROUND_SHADOWS_FIRST}>
      <shapeGeometry args={[shapes]} />
      <meshBasicMaterial map={texture} transparent opacity={STRENGTH} depthWrite={false} />
    </mesh>
  );
}

function footprintOf({ cover, shift }: Level): { slabs: Slab[]; frame: Frame } {
  const slabs = cover.map(({ x, z, width, depth }) => ({
    x: x - shift.x - TO_OUTER_FACE,
    z: z - shift.z - TO_OUTER_FACE,
    width: width + TO_OUTER_FACE * 2,
    depth: depth + TO_OUTER_FACE * 2,
  }));
  const { left, right, top, bottom } = boundsOf([
    { x: 0, z: 0 },
    ...slabs.flatMap(({ x, z, width, depth }) => [
      { x, z },
      { x: x + width, z: z + depth },
    ]),
  ]);
  const side = Math.max(right - left, bottom - top) + SPREAD * 2;
  return { slabs, frame: { left: left - SPREAD, top: top - SPREAD, side } };
}

function shadowTexture(slabs: Slab[], { left, top, side }: Frame): CanvasTexture {
  const texture = createCanvasTexture((context) => {
    const { width } = context.canvas;
    const scale = width / side;
    context.shadowColor = "#000000";
    context.shadowBlur = SOFTNESS * 2 * scale;
    context.shadowOffsetX = width;
    context.scale(scale, scale);
    for (const slab of slabs) {
      context.rect(slab.x - left - side, slab.z - top, slab.width, slab.depth);
    }
    context.fill();
  });
  texture.flipY = false;
  texture.repeat.set(1 / side, 1 / side);
  texture.offset.set(-left / side, -top / side);
  return texture;
}

function cornersOf({ left, top, side }: Frame): Spot[] {
  return [
    { x: left, z: top },
    { x: left + side, z: top },
    { x: left + side, z: top + side },
    { x: left, z: top + side },
  ];
}
