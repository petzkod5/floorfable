import type { ArrangedPiece } from "../../arrangement.ts";
import { fitsUnderCabinets, hangsOnWall } from "./appliances.ts";
import { asShown } from "./arrange.ts";
import type { FloorToArrange, Place } from "./arrange.ts";
import { endsOfSize, reachFrom } from "./cabinet-ends.ts";
import type { End, Ends } from "./cabinet-ends.ts";
import { hangs, isCorner, leavesRoomBelow } from "./cabinets.ts";
import type { ShownPiece } from "./catalog.ts";
import { heightsTakenBy, isLevelWith } from "./footing.ts";
import { isHanging } from "./hanging.ts";

export type JointKind = "over-range" | "under-cabinet" | "beside" | "behind" | "above";
export type RowSide = "left" | "right";
export type Joint = { place: Place; rowAngle: number; turn: number; kind: JointKind };
type Joined = Omit<Joint, "kind">;

const IN_ROWS = new Set<ShownPiece["type"]>([
  "cabinet",
  "appliance",
  "fitted-shower",
  "fridge",
  "stove",
  "sink",
  "washer",
  "dryer",
]);
const HALF_TURN = Math.PI;

export function linesUpByItself(piece: ArrangedPiece): boolean {
  return IN_ROWS.has(piece.kind === "simple" ? piece.type : piece.kind);
}

export function jointsFor(floor: FloorToArrange, piece: ArrangedPiece): Joint[] {
  const held = asShown(piece, floor);
  const neighbors = neighborsOf(floor, piece);
  return [...jointsInRows(held, neighbors, isHanging(piece)), ...jointsToHang(held, neighbors)];
}

function jointsInRows(held: ShownPiece, neighbors: ShownPiece[], isHung: boolean): Joint[] {
  const heights = heightsTakenBy(held);
  const { left, right } = endsOf(held);
  return neighbors.flatMap((neighbor) => {
    const ends = endsOf(neighbor);
    const isLevel = isLevelWith(heights, heightsTakenBy(neighbor));
    if (!isLevel && (!isHung || neighbor.bottom > held.bottom)) {
      return [];
    }
    const beside = [joinEnds(left, neighbor, ends.right), joinEnds(right, neighbor, ends.left)];
    if (isLevel) {
      const behind = hasFreeBack(held) && hasFreeBack(neighbor) ? backToBack({ left, right }, neighbor, ends) : [];
      return [...asKind("beside", beside), ...asKind("behind", behind)];
    }
    return asKind("above", [...beside, ...joinSameEnds(held, neighbor)]);
  });
}

export function jointBeside(
  floor: FloorToArrange,
  piece: ArrangedPiece,
  { neighbor, side }: { neighbor: ArrangedPiece; side: RowSide },
): Joint {
  const { left, right } = endsOf(asShown(piece, floor));
  const standing = asShown(neighbor, floor);
  const ends = endsOf(standing);
  const joined = side === "left" ? joinEnds(right, standing, ends.left) : joinEnds(left, standing, ends.right);
  return { ...joined, kind: "beside" };
}

function asKind(kind: JointKind, joints: Joined[]): Joint[] {
  return joints.map((joint) => ({ ...joint, kind }));
}

function jointsToHang(held: ShownPiece, neighbors: ShownPiece[]): Joint[] {
  if (held.type !== "appliance" || !hangsOnWall(held.appliance)) {
    return [];
  }
  const ranges = neighbors.filter((neighbor) => isForCooking(neighbor));
  const cabinets = fitsUnderCabinets(held.appliance) ? neighbors.filter((one) => isStraightWallCabinet(one)) : [];
  return [
    ...asKind(
      "over-range",
      ranges.map((range) => joinMiddles(held, range)),
    ),
    ...asKind(
      "under-cabinet",
      cabinets.flatMap((cabinet) => [joinMiddles(held, cabinet), ...joinSameEnds(held, cabinet)]),
    ),
  ];
}

function isStraightWallCabinet(piece: ShownPiece): boolean {
  return piece.type === "cabinet" && leavesRoomBelow(piece.cabinet) && !isCorner(piece.cabinet);
}

function isForCooking(piece: ShownPiece): boolean {
  if (piece.type === "cabinet") {
    return piece.cooktop !== undefined;
  }
  return piece.type === "stove" || (piece.type === "appliance" && piece.top !== undefined);
}

function hasFreeBack(piece: ShownPiece): boolean {
  if (piece.type === "appliance") {
    return !hangsOnWall(piece.appliance);
  }
  if (piece.type === "fitted-shower") {
    return false;
  }
  return piece.type !== "cabinet" || !(isCorner(piece.cabinet) || hangs(piece.cabinet));
}

function backToBack({ left, right }: Ends, neighbor: Place, ends: Ends): Joined[] {
  return [
    joinEnds(right, neighbor, { ...ends.left, turn: HALF_TURN }),
    joinEnds(left, neighbor, { ...ends.right, turn: HALF_TURN }),
  ];
}

function neighborsOf(floor: FloorToArrange, { id }: ArrangedPiece): ShownPiece[] {
  return floor.onShow.pieces
    .filter((piece) => piece.id !== id)
    .map((piece) => asShown(piece, floor))
    .filter(({ type }) => IN_ROWS.has(type));
}

function endsOf(piece: ShownPiece): Ends {
  return endsOfSize(piece, piece.type === "cabinet" && isCorner(piece.cabinet));
}

function joinSameEnds(piece: ShownPiece, neighbor: ShownPiece): Joined[] {
  const [{ left, right }, ends] = [endsOf(piece), endsOf(neighbor)];
  return [joinEnds(left, neighbor, ends.left), joinEnds(right, neighbor, ends.right)];
}

function joinMiddles(piece: ShownPiece, neighbor: ShownPiece): Joined {
  return joinEnds(middleOfBack(piece), neighbor, middleOfBack(neighbor));
}

function middleOfBack({ depth }: ShownPiece): End {
  return { across: 0, out: -depth / 2, turn: 0 };
}

function joinEnds({ turn, ...end }: End, neighbor: Place, to: End): Joined {
  const rowAngle = neighbor.angle + to.turn;
  const angle = rowAngle - turn;
  const back = reachFrom(neighbor.at, neighbor.angle, to);
  return { place: { at: reachFrom(back, angle, { across: -end.across, out: -end.out }), angle }, rowAngle, turn };
}
