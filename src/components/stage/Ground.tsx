import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { Color } from "three";

import { sunStrength } from "../../lib/daylight.ts";
import { GROUND_HEIGHT } from "../../lib/house/level.ts";
import type { Level } from "../../lib/house/level.ts";
import type { Spot } from "../../lib/plan/geometry.ts";
import { sunAt } from "../../lib/sun.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { ContactShadow } from "./ContactShadow.tsx";
import { GROUND_SHADOWS_FIRST } from "./draw-order.ts";
import type { EntryRef } from "./entry.ts";
import { GroundMaterial } from "./ground-material.ts";
import { NorthArrow } from "./NorthArrow.tsx";
import { GROUND } from "./photo/scene-parts.ts";
import { useRoomShape } from "./use-room-shape.ts";

type GroundProps = {
  level: Level;
  size: number;
  sun: SunSettings | null;
  holes: Spot[][];
  walking: boolean;
  entry: EntryRef;
};

const SUN_SHADOW_HEIGHT = -0.025;
const CONTACT_SHADOW_HEIGHT = -0.02;
const DARKEST_SUN_SHADOW = 0.4;

export function Ground({ level, size, sun, holes, walking, entry }: GroundProps): ReactNode {
  const scene = useThree((state) => state.scene);
  const shade = sun ? DARKEST_SUN_SHADOW * Math.min(1, sunStrength(sunAt(sun).altitude) * 3) : 0;
  const material = useMemo(() => new GroundMaterial(), []);
  useEffect(() => () => material.dispose(), [material]);
  const shapes = useRoomShape(
    useMemo(() => squareOf(size * 20), [size]),
    holes,
  );
  useFrame(() => {
    if (scene.background instanceof Color) {
      material.match(scene.background, walking ? entry.current.progress : 0);
    }
  });
  return (
    <>
      <group rotation-x={-Math.PI / 2} scale-y={-1}>
        <mesh name={holes.length === 0 ? GROUND : ""} position-z={GROUND_HEIGHT} material={material}>
          <shapeGeometry args={[shapes]} />
        </mesh>
        {shade > 0 && (
          <mesh position-z={SUN_SHADOW_HEIGHT} renderOrder={GROUND_SHADOWS_FIRST} receiveShadow>
            <shapeGeometry args={[shapes]} />
            <shadowMaterial opacity={shade} depthWrite={false} />
          </mesh>
        )}
        <group position-z={CONTACT_SHADOW_HEIGHT}>
          <ContactShadow level={level} holes={holes} />
        </group>
      </group>
      {sun && !walking && <NorthArrow plan={level.plan} facing={sun.facing} />}
    </>
  );
}

function squareOf(reach: number): Spot[] {
  return [
    { x: -reach, z: -reach },
    { x: reach, z: -reach },
    { x: reach, z: reach },
    { x: -reach, z: reach },
  ];
}
