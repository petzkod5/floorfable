import type { ReactNode } from "react";

import { doorSeam } from "../../../lib/plan/furniture/appliances.ts";
import { BACK_PANEL, burnerSpots, cooktopBurners, cooktopOn } from "../../../lib/plan/furniture/burner-spots.ts";
import type { BurnerSpot } from "../../../lib/plan/furniture/burner-spots.ts";
import type { ShownAppliance, Size } from "../../../lib/plan/furniture/catalog.ts";

const FRONT_LINE = 0.05;
const BURNER = 0.08;

export function ApplianceMark({ appliance: piece }: { appliance: ShownAppliance }): ReactNode {
  const { appliance, width, depth, top } = piece;
  const front = depth / 2 - FRONT_LINE;
  const seam = doorSeam(appliance, width);
  return (
    <>
      <line x1={-width / 2} x2={width / 2} y1={front} y2={front} />
      {seam !== null && <line x1={seam} x2={seam} y1={front} y2={depth / 2} />}
      {appliance === "freestanding-range" && <BackPanel width={width} at={BACK_PANEL.depth - depth / 2} />}
      {top !== undefined && <Burners spots={burnerSpots(piece)} />}
    </>
  );
}

export function CooktopMark({ size }: { size: Size }): ReactNode {
  const { z, width, depth } = cooktopOn(size);
  return (
    <>
      <rect x={-width / 2} y={z - depth / 2} width={width} height={depth} />
      <Burners spots={cooktopBurners(size)} />
    </>
  );
}

function Burners({ spots }: { spots: BurnerSpot[] }): ReactNode {
  return spots.map(({ x, z }) => <circle key={`${x},${z}`} cx={x} cy={z} r={BURNER} />);
}

function BackPanel({ width, at }: { width: number; at: number }): ReactNode {
  return <line x1={-width / 2} x2={width / 2} y1={at} y2={at} />;
}
