import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import type { Mesh } from "three";

import { ceilingLamps } from "../../lib/house/ceiling-lamps.ts";
import type { Spot } from "../../lib/plan/geometry.ts";
import type { Plan } from "../../lib/plan/model.ts";
import { ceilingLampShape } from "./ceiling-lamp-shape.ts";
import type { EntryRef } from "./entry.ts";
import { FurnitureMaterial } from "./furniture-material.ts";
import { CEILING_LAMPS } from "./photo/scene-parts.ts";
import type { FurnitureRelief } from "./relief/furniture-relief.ts";

type CeilingLampsProps = {
  plan: Plan;
  openings: Spot[][];
  relief: FurnitureRelief | null;
  entry: EntryRef;
};

export function CeilingLamps({ plan, openings, relief, entry }: CeilingLampsProps): ReactNode {
  const shape = useMemo(() => ceilingLampShape(ceilingLamps(plan, openings)), [plan, openings]);
  const material = useMemo(() => new FurnitureMaterial(relief), [relief]);
  const mesh = useRef<Mesh>(null);

  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    if (mesh.current) {
      mesh.current.visible = entry.current.isUnderRoof;
    }
  });

  return (
    shape.hasAttribute("position") && <mesh ref={mesh} name={CEILING_LAMPS} geometry={shape} material={material} />
  );
}
