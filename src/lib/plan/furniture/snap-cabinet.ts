import type { ArrangedPiece } from "../../arrangement.ts";
import { facing } from "../box.ts";
import type { Box } from "../box.ts";
import { dot, firstWallOn } from "../first-wall.ts";
import { distance } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import { away } from "../path.ts";
import { asShown, checkerFor } from "./arrange.ts";
import type { FloorToArrange, Place } from "./arrange.ts";
import { alongAt } from "./cabinet-ends.ts";
import { jointsFor } from "./cabinet-joints.ts";
import type { Joint, JointKind } from "./cabinet-joints.ts";
import { isCorner } from "./cabinets.ts";
import type { Size } from "./catalog.ts";
import { heightsTakenBy, isLevelWith } from "./footing.ts";
import { isHanging } from "./hanging.ts";
import { SIDES } from "./poses.ts";
import type { Side } from "./poses.ts";
import { isSameWay, snapToWall } from "./snap-to-wall.ts";

type Snap = (wanted: Place, keepsAngle?: boolean) => Place;
type Start = Place & { isOnWall: boolean };
type InRoom = { size: Size; walls: Box[]; turnsIntoCorners: boolean };

const TO_NEIGHBOR = 0.15;
const TO_MIDDLE_OF_RANGE = 0.3;
const TO_EDGE_BELOW = 0.05;
const TO_CORNER = 0.15;
const TO_TURN_INTO_CORNER = 0.5;
const CLEAR_OF_WALL = 0.01;

export function snappingToRow(floor: FloorToArrange, piece: ArrangedPiece): Snap {
  const refusalAt = checkerFor(floor, piece);
  const joints = jointsFor(floor, piece);
  const ofKinds = (...kinds: JointKind[]): Joint[] => joints.filter(({ kind }) => kinds.includes(kind));
  const [overRange, underCabinet] = [ofKinds("over-range"), ofKinds("under-cabinet")];
  const [flush, above] = [ofKinds("beside", "behind"), ofKinds("above")];
  const room = roomBeside(floor, piece);

  return (wanted, keepsAngle = false) => {
    const mayTurnTo = ({ angle }: Place): boolean => !keepsAngle || isSameWay(angle, wanted.angle);
    const start = startFrom(wanted, snapToWall(floor, piece, wanted), mayTurnTo);
    const places = [
      ...nearestFirst(start, placesAt(overRange, start, TO_MIDDLE_OF_RANGE)),
      ...nearestFirst(start, placesAt(underCabinet, start, TO_NEIGHBOR)),
      ...nearestFirst(start, [...placesAt(flush, start, TO_NEIGHBOR), ...cornersNear(start, room)]),
      ...nearestFirst(start, placesAt(above, start, TO_EDGE_BELOW)),
      start,
    ];
    const { at, angle } =
      places.find((place) => mayTurnTo(place) && refusalAt(place) === null) ??
      (isHanging(piece) ? start : { at: wanted.at, angle: start.angle });
    return { at, angle };
  };
}

export function flushPlace(floor: FloorToArrange, piece: ArrangedPiece, joint: Joint): Place {
  const wanted = { at: joint.place.at, angle: joint.rowAngle };
  const [inRow = joint.place] = placesAt([joint], startOnWall(floor, piece, wanted), TO_NEIGHBOR);
  return inRow;
}

export function placesInCorners(floor: FloorToArrange, piece: ArrangedPiece, wanted: Place[]): Place[] {
  const room = roomBeside(floor, piece);
  return wanted.flatMap((place) => cornersNear(startOnWall(floor, piece, place), room));
}

function startOnWall(floor: FloorToArrange, piece: ArrangedPiece, wanted: Place): Start {
  return startFrom(wanted, snapToWall(floor, piece, wanted), () => true);
}

function roomBeside(floor: FloorToArrange, piece: ArrangedPiece): InRoom {
  return {
    size: asShown(piece, floor),
    walls: wallsBeside(floor, piece),
    turnsIntoCorners: piece.kind === "cabinet" && isCorner(piece.type),
  };
}

function startFrom(wanted: Place, onWall: Place, mayTurnTo: (place: Place) => boolean): Start {
  return onWall !== wanted && mayTurnTo(onWall) ? { ...onWall, isOnWall: true } : { ...wanted, isOnWall: false };
}

function wallsBeside(floor: FloorToArrange, piece: ArrangedPiece): Box[] {
  const { footing } = floor;
  const heights = heightsTakenBy(asShown(piece, floor));
  return isHanging(piece)
    ? footing.wallParts.filter((part) => isLevelWith(part, heights)).map(({ box }) => box)
    : footing.walls;
}

function placesAt(joints: Joint[], start: Start, reach: number): Place[] {
  return joints.flatMap(({ place, rowAngle, turn, kind }) => {
    const off = { x: place.at.x - start.at.x, z: place.at.z - start.at.z };
    const along = alongAt(rowAngle);
    const sideways = dot(off, along);
    if (Math.abs(sideways) > reach || Math.abs(dot(off, facing(rowAngle))) > TO_NEIGHBOR) {
      return [];
    }
    if (!start.isOnWall) {
      return [place];
    }
    return kind !== "behind" && isSameWay(rowAngle, start.angle)
      ? [{ at: away(start.at, along, sideways), angle: start.angle - turn }]
      : [];
  });
}

function cornersNear(start: Start, { size, walls, turnsIntoCorners }: InRoom): Place[] {
  const reach = turnsIntoCorners ? TO_TURN_INTO_CORNER : TO_CORNER;
  return SIDES.flatMap((side) => {
    const gap = start.isOnWall ? gapBeside(start, side, { size, walls }) : Infinity;
    const turn = turnsIntoCorners && side === 1 ? Math.PI / 2 : 0;
    return gap > reach ? [] : [{ at: away(start.at, alongAt(start.angle), side * gap), angle: start.angle - turn }];
  });
}

function gapBeside({ at, angle }: Place, side: Side, { size, walls }: Pick<InRoom, "size" | "walls">): number {
  const along = alongAt(angle);
  const farthest = size.width / 2 + TO_TURN_INTO_CORNER * 2;
  const reaches = SIDES.map((edge) => {
    const start: Spot = away(at, facing(angle), edge * (size.depth / 2 - CLEAR_OF_WALL));
    const wall = firstWallOn({ start, end: away(start, along, side * farthest) }, walls);
    return wall ? distance(start, wall.point) : Infinity;
  });
  return Math.min(...reaches) - size.width / 2;
}

function nearestFirst(start: Place, places: Place[]): Place[] {
  return places.toSorted((one, other) => distance(one.at, start.at) - distance(other.at, start.at));
}
