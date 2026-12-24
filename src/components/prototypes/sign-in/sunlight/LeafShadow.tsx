import type { ReactNode } from "react";

import styles from "./sunlight.module.css";

type Stem = { lean: number; length: number; bend: number; leaves: number };

const STEMS: Stem[] = [
  { lean: -34, length: 430, bend: -90, leaves: 9 },
  { lean: -12, length: 560, bend: -50, leaves: 12 },
  { lean: 9, length: 500, bend: 46, leaves: 11 },
  { lean: 31, length: 400, bend: 88, leaves: 8 },
];

export function LeafShadow(): ReactNode {
  return (
    <svg className={styles["leaves"]} viewBox="-300 -620 600 620">
      {STEMS.map((stem) => (
        <path key={stem.lean} d={drawStem(stem)} transform={`rotate(${stem.lean})`} />
      ))}
    </svg>
  );
}

function drawStem({ length, bend, leaves }: Stem): string {
  const stalk = `M-3 0Q${bend * 0.2 - 2} ${-length * 0.6} ${bend} ${-length}Q${bend * 0.2 + 2} ${-length * 0.6} 3 0z`;
  const parts = Array.from({ length: leaves }, (_, index) => {
    const along = 0.24 + (0.76 * index) / (leaves - 1);
    const x = 2 * (1 - along) * along * bend * 0.2 + along * along * bend;
    const y = -(2 * (1 - along) * along * 0.6 + along * along) * length;
    const side = index % 2 === 0 ? 1 : -1;
    const isTip = index === leaves - 1;
    return drawLeaf(
      [x, y],
      isTip ? -90 + bend * 0.3 : -90 + side * (62 - 22 * along) + bend * 0.3 * along,
      104 - 44 * along,
    );
  });
  return stalk + parts.join("");
}

function drawLeaf([x, y]: readonly [number, number], angle: number, length: number): string {
  const turned = (along: number, across: number): string => {
    const radians = (angle * Math.PI) / 180;
    const toX = x + along * Math.cos(radians) - across * Math.sin(radians);
    const toY = y + along * Math.sin(radians) + across * Math.cos(radians);
    return `${toX.toFixed(1)} ${toY.toFixed(1)}`;
  };
  const wide = length * 0.21;
  return [
    `M${x.toFixed(1)} ${y.toFixed(1)}`,
    `C${turned(length * 0.25, wide)} ${turned(length * 0.65, wide)} ${turned(length, 0)}`,
    `C${turned(length * 0.65, -wide)} ${turned(length * 0.25, -wide)} ${turned(0, 0)}z`,
  ].join("");
}
