import { facing, footprint } from "../box.ts";
import type { Box } from "../box.ts";
import type { Spot } from "../geometry.ts";
import { barrierOf, isClear, LONGEST_HOP } from "../walk.ts";
import { blocksTheWay } from "./catalog.ts";
import type { ShowerSide, ShownPiece, ShownShower } from "./catalog.ts";
import { benchLength, benchReach } from "./shower-benches.ts";
import type { ShowerBench } from "./shower-benches.ts";
import { gapBehind, insideOf, POST, TILED_WALL, wayInOf } from "./shower-layout.ts";
import { isTubEntrance } from "./tubs.ts";

const ALONG: Spot = { x: 1, z: 0 };

export function boxesInTheWay(piece: ShownPiece): Box[] {
  if (!blocksTheWay(piece)) {
    return [];
  }
  return piece.type === "fitted-shower" && !isTubEntrance(piece.entrance) ? showerParts(piece) : [footprint(piece)];
}

export function isInTheWayOf(person: Spot, piece: ShownPiece): boolean {
  const barriers = boxesInTheWay(piece).map((box) => barrierOf(box));
  return !isClear(person, barriers, LONGEST_HOP);
}

function showerParts(shower: ShownShower): Box[] {
  const { bench } = shower;
  const parts = [...closedSides(shower), ...besideWayIn(shower), ...(bench ? benchParts(shower, bench) : [])];
  return parts.map((part) => placedWith(shower, part));
}

function closedSides(shower: ShownShower): Box[] {
  const { width, depth } = shower;
  const thicknessOf = (side: ShowerSide): number => (gapBehind(shower, side) === null ? POST : TILED_WALL);
  const [back, left, right] = [thicknessOf("back"), thicknessOf("left"), thicknessOf("right")];
  return [
    { at: { x: 0, z: (back - depth) / 2 }, along: ALONG, width, depth: back },
    { at: { x: (left - width) / 2, z: 0 }, along: ALONG, width: left, depth },
    { at: { x: (width - right) / 2, z: 0 }, along: ALONG, width: right, depth },
  ];
}

function besideWayIn(shower: ShownShower): Box[] {
  const wayIn = wayInOf(shower);
  const { front } = insideOf(shower);
  const edge = shower.width / 2;
  const closed = [
    { from: -edge, to: wayIn.from },
    { from: wayIn.to, to: edge },
  ];
  return closed.map(({ from, to }) => ({
    at: { x: (from + to) / 2, z: front },
    along: ALONG,
    width: to - from,
    depth: POST,
  }));
}

function benchParts(shower: ShownShower, bench: ShowerBench): Box[] {
  const length = benchLength(bench, shower);
  const reach = benchReach(bench, 0);
  const toBench = bench.side === "left" ? -1 : 1;
  const spotAt = (fromSide: number, fromBack: number): Spot => ({
    x: toBench * (shower.width / 2 - fromSide),
    z: fromBack - shower.depth / 2,
  });
  if (bench.kind === "end") {
    return [{ at: spotAt(reach / 2, length / 2), along: ALONG, width: reach, depth: length }];
  }
  const slant = Math.hypot(reach, length);
  const alongSlant = { x: (toBench * reach) / slant, z: length / slant };
  return [
    { at: spotAt(reach / 4, length / 4), along: ALONG, width: reach / 2, depth: length / 2 },
    { at: spotAt(reach / 2, length / 2), along: alongSlant, width: slant, depth: 0 },
  ];
}

function placedWith({ at, angle, width, depth }: ShownShower, part: Box): Box {
  const { along } = footprint({ at, angle, width, depth });
  const ahead = facing(angle);
  const turned = ({ x, z }: Spot): Spot => ({ x: along.x * x + ahead.x * z, z: along.z * x + ahead.z * z });
  const from = turned(part.at);
  return { ...part, at: { x: at.x + from.x, z: at.z + from.z }, along: turned(part.along) };
}
