import { facing, footprint } from "../box.ts";
import { firstWallOn } from "../first-wall.ts";
import type { Segment, Spot } from "../geometry.ts";
import type { Wall } from "../model.ts";
import { away } from "../path.ts";
import type { ShowerSide, ShownPiece, ShownShower, WalledSide } from "./catalog.ts";
import { partsOf } from "./footing.ts";
import type { WallPart } from "./footing.ts";

type Outward = { side: ShowerSide; from: Spot; along: Spot; out: Spot; length: number };
type Behind = { gap: number } | "nothing" | "opening";

const FROM_INSIDE = 0.1;
const FARTHEST_WALL = 0.08;
const POINTS = 12;
const MOSTLY = 0.8;

export function withWalledSides(pieces: ShownPiece[], walls: Wall[]): ShownPiece[] {
  if (!pieces.some(({ type }) => type === "fitted-shower")) {
    return pieces;
  }
  const parts = walls.flatMap((wall) => partsOf(wall));
  return pieces.map((piece) =>
    piece.type === "fitted-shower" ? { ...piece, walledSides: walledSidesOf(piece, parts) } : piece,
  );
}

export function walledSidesOf(shower: ShownShower, parts: WallPart[]): WalledSide[] {
  return sidesOf(shower).flatMap(({ side, from, along, out, length }) => {
    const behind = Array.from({ length: POINTS }, (_, index) => {
      const start = away(away(from, along, ((index + 0.5) / POINTS) * length), out, -FROM_INSIDE);
      return behindAt({ start, end: away(start, out, FROM_INSIDE + FARTHEST_WALL) }, shower, parts);
    });
    const gaps = behind.flatMap((one) => (typeof one === "string" ? [] : [one.gap]));
    return behind.includes("opening") || gaps.length < POINTS * MOSTLY ? [] : [{ side, gap: Math.min(...gaps) }];
  });
}

function sidesOf({ at, angle, width, depth }: ShownShower): Outward[] {
  const { along } = footprint({ at, angle, width, depth });
  const ahead = facing(angle);
  const backward = { x: -ahead.x, z: -ahead.z };
  const toLeft = { x: -along.x, z: -along.z };
  const back = away(at, backward, depth / 2);
  const [left, right] = [away(back, toLeft, width / 2), away(back, along, width / 2)];
  return [
    { side: "back", from: left, along, out: backward, length: width },
    { side: "left", from: left, along: ahead, out: toLeft, length: depth },
    { side: "right", from: right, along: ahead, out: along, length: depth },
  ];
}

function behindAt(line: Segment, { bottom, height }: ShownShower, parts: WallPart[]): Behind {
  const hit = parts.filter(({ box }) => firstWallOn(line, [box]) !== null);
  const isTall = ({ isSolid, bottom: from, top }: WallPart): boolean =>
    isSolid && from <= bottom && top >= bottom + height;
  const wall = firstWallOn(
    line,
    hit.filter((part) => isTall(part)).map(({ box }) => box),
  );
  if (wall) {
    const reach = Math.hypot(wall.point.x - line.start.x, wall.point.z - line.start.z);
    return { gap: Math.max(0, reach - FROM_INSIDE) };
  }
  return hit.length > 0 ? "opening" : "nothing";
}
