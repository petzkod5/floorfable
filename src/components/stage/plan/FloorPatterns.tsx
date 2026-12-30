import type { ReactNode } from "react";

import type { Finish, FloorMaterial } from "../../../lib/plan/flooring/flooring.ts";
import { patternName, toneOn } from "./pattern-for.ts";

type PatternSize = { width: number; height: number; lines: string };

const PATTERNS: Record<FloorMaterial, PatternSize> = {
  wood: { width: 2.4, height: 0.6, lines: "M0 0H2.4M0 0.3H2.4M0.5 0V0.3M1.7 0.3V0.6" },
  tile: { width: 0.4, height: 0.4, lines: "M0 0H0.4M0 0V0.4" },
  concrete: { width: 0.9, height: 0.9, lines: "M0.1 0.2h0.03M0.5 0.1h0.03M0.75 0.45h0.03M0.3 0.55h0.03M0.6 0.8h0.03" },
  carpet: { width: 0.4, height: 0.4, lines: "M0.05 0.15l0.05 -0.09l0.05 0.09M0.25 0.35l0.05 -0.09l0.05 0.09" },
};

export function FloorPatterns({ id, finishes }: { id: string; finishes: Finish[] }): ReactNode {
  const patterns = new Map(finishes.map((finish) => [patternName(finish), finish]));
  return [...patterns].map(([name, { material, color }]) => {
    const { width, height, lines } = PATTERNS[material];
    return (
      <pattern key={name} id={`${id}${name}`} width={width} height={height} patternUnits="userSpaceOnUse">
        <path className="plan-floor-lines" data-material={material} data-tone={toneOn(color)} d={lines} />
      </pattern>
    );
  });
}
