import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactNode } from "react";
import type { Group } from "three";

import type { LiftRef } from "./lift.ts";

const JUST_AFTER_WALKER = -0.9;

export function Lifted({ lift, children }: { lift: LiftRef; children: ReactNode }): ReactNode {
  const group = useRef<Group>(null);
  useFrame(() => {
    group.current?.position.setY(lift.current.height);
  }, JUST_AFTER_WALKER);
  return <group ref={group}>{children}</group>;
}
