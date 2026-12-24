import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { Color } from "three";
import type { MeshBasicMaterial } from "three";

import type { Plan } from "../../lib/plan/model.ts";
import { createCanvasTexture } from "./canvas-texture.ts";
import type { EntryRef } from "./entry.ts";
import { GROUND } from "./photo/scene-parts.ts";

type SweepProps = { plan: Plan; size: number; shadow: number; walking: boolean; entry: EntryRef };

const SHADOW_SPREAD = 1.5;
const SUN_SHADOW_SHARE = 0.3;
const EVEN = new Color(1, 1, 1);
const EARTH = new Color(0.62, 0.42, 0.29);

export function Sweep({ plan, size, shadow, walking, entry }: SweepProps): ReactNode {
  const scene = useThree((state) => state.scene);
  const floor = useRef<MeshBasicMaterial>(null);
  const tint = useMemo(() => new Color(), []);
  useFrame(() => {
    if (scene.background instanceof Color) {
      tint.lerpColors(EVEN, EARTH, walking ? entry.current.progress : 0);
      floor.current?.color.copy(scene.background).multiply(tint);
    }
  });
  return (
    <group rotation-x={-Math.PI / 2} position-y={-0.03}>
      <mesh name={GROUND}>
        <planeGeometry args={[size * 40, size * 40]} />
        <meshBasicMaterial ref={floor} />
      </mesh>
      <mesh position-z={0.004} receiveShadow>
        <planeGeometry args={[size * 8, size * 8]} />
        <shadowMaterial opacity={shadow * SUN_SHADOW_SHARE} transparent depthWrite={false} />
      </mesh>
      <ContactShadow plan={plan} shadow={shadow} />
    </group>
  );
}

function ContactShadow({ plan, shadow }: { plan: Plan; shadow: number }): ReactNode {
  const width = plan.width + SHADOW_SPREAD * 2;
  const depth = plan.depth + SHADOW_SPREAD * 2;
  const texture = useMemo(
    () => createCanvasTexture((context) => drawShadow(context, SHADOW_SPREAD / width, SHADOW_SPREAD / depth)),
    [width, depth],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position-z={0.008}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial map={texture} transparent opacity={shadow} depthWrite={false} />
    </mesh>
  );
}

function drawShadow(context: CanvasRenderingContext2D, across: number, down: number): void {
  const { width, height } = context.canvas;
  context.filter = "blur(9px)";
  context.fillStyle = "#000000";
  context.fillRect(across * width, down * height, width * (1 - across * 2), height * (1 - down * 2));
}
