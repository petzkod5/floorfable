import type { ReactNode } from "react";
import { BoxGeometry, MeshBasicMaterial } from "three";
import type { Material } from "three";

import { MARKS_LAST } from "../draw-order.ts";
import type { Verdict } from "../plan/take-hold.ts";
import { CUT_EDGE, GOOD, REFUSED } from "../stage-colors.ts";

type FloorMarkProps = { width: number; depth: number; verdict: Verdict };
type Beam = { key: string; x: number; z: number; length: number; turn: number };
type Look = { bright: Material; dark: Material };

const THICKNESS = 0.02;
const RIM = 2.2;
const LOW = 0.2;
const BOX = new BoxGeometry();
const LOOKS: Record<Verdict, Look> = {
  good: { bright: lineOf(GOOD, true), dark: lineOf(CUT_EDGE, true) },
  refused: { bright: lineOf(REFUSED, false), dark: lineOf(CUT_EDGE, false) },
};

export function FloorMark({ width, depth, verdict }: FloorMarkProps): ReactNode {
  const { bright, dark } = LOOKS[verdict];
  const beams = verdict === "good" ? sidesOf(width, depth) : [...sidesOf(width, depth), ...crossOver(width, depth)];
  return beams.map(({ key, x, z, length, turn }) => (
    <group key={key} position={[x, THICKNESS * LOW, z]} rotation={[0, turn, 0]}>
      <mesh
        geometry={BOX}
        material={dark}
        renderOrder={MARKS_LAST}
        scale={[length + THICKNESS * RIM, THICKNESS * LOW, THICKNESS * RIM]}
      />
      <mesh
        geometry={BOX}
        material={bright}
        renderOrder={MARKS_LAST + 1}
        scale={[length + THICKNESS, THICKNESS * LOW * 2, THICKNESS]}
      />
    </group>
  ));
}

function sidesOf(width: number, depth: number): Beam[] {
  return [
    { key: "front", x: 0, z: depth / 2, length: width, turn: 0 },
    { key: "back", x: 0, z: -depth / 2, length: width, turn: 0 },
    { key: "left", x: -width / 2, z: 0, length: depth, turn: Math.PI / 2 },
    { key: "right", x: width / 2, z: 0, length: depth, turn: Math.PI / 2 },
  ];
}

function crossOver(width: number, depth: number): Beam[] {
  const length = Math.hypot(width, depth);
  const turn = Math.atan2(depth, width);
  return [
    { key: "one way", x: 0, z: 0, length, turn },
    { key: "the other way", x: 0, z: 0, length, turn: -turn },
  ];
}

function lineOf(color: string, depthTest: boolean): Material {
  return new MeshBasicMaterial({ color, transparent: true, depthTest, depthWrite: false });
}
