import type { ReactNode } from "react";

import type { ShowerSide, ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { benchOutline } from "../../../lib/plan/furniture/shower-benches.ts";
import { isTubEntrance } from "../../../lib/plan/furniture/tubs.ts";
import { pathAround } from "./shapes.ts";
import { TubMark } from "./TubMark.tsx";

const WALL = 0.06;
const FRONT = 0.05;
const LEAF = 0.45;
const DRAIN = 0.06;

export function ShowerMark({ shower }: { shower: ShownShower }): ReactNode {
  const { walledSides = [] } = shower;
  return (
    <>
      {walledSides.map(({ side }) => (
        <TiledSide key={side} side={side} shower={shower} />
      ))}
      {isTubEntrance(shower.entrance) ? (
        <TubMark tub={shower} />
      ) : (
        <>
          {shower.bench && <path d={pathAround([benchOutline(shower, shower.bench)])} />}
          <circle r={DRAIN} />
          <Entrance shower={shower} />
        </>
      )}
    </>
  );
}

function TiledSide({ side, shower: { width, depth } }: { side: ShowerSide; shower: ShownShower }): ReactNode {
  if (side === "back") {
    return <line x1={-width / 2} x2={width / 2} y1={WALL - depth / 2} y2={WALL - depth / 2} />;
  }
  const x = side === "left" ? WALL - width / 2 : width / 2 - WALL;
  return <line x1={x} x2={x} y1={-depth / 2} y2={depth / 2} />;
}

function Entrance({ shower: { width, depth, entrance, fixedSide } }: { shower: ShownShower }): ReactNode {
  const toward = fixedSide === "left" ? 1 : -1;
  const edge = (-toward * width) / 2;
  const front = depth / 2 - FRONT;
  if (entrance === "hinged") {
    return <line x1={edge} x2={edge + toward * LEAF} y1={front} y2={front - LEAF} />;
  }
  return entrance === "open" ? (
    <line x1={edge} x2={0} y1={front} y2={front} />
  ) : (
    <>
      <line x1={edge} x2={toward * FRONT} y1={front - FRONT} y2={front - FRONT} />
      <line x1={-toward * FRONT} x2={-edge} y1={front} y2={front} />
    </>
  );
}
