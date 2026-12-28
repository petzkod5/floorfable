import type { ArrangedPiece, CabinetPiece } from "../../arrangement.ts";
import { facing } from "../box.ts";
import type { Spot } from "../geometry.ts";
import { away } from "../path.ts";
import { asShown } from "./arrange.ts";
import type { FloorToArrange, Place } from "./arrange.ts";
import { isCorner } from "./cabinets.ts";
import type { ShownPiece } from "./catalog.ts";
import { heightsTakenBy, isLevelWith } from "./footing.ts";
import { isHanging } from "./hanging.ts";

export type Joint = { place: Place; rowAngle: number; turn: number; isFlush: boolean };
type End = { across: number; out: number; turn: number };
type Ends = { left: End; right: End };

const APPLIANCES = new Set<ShownPiece["type"]>(["fridge", "stove", "sink", "washer", "dryer"]);
const QUARTER_TURN = Math.PI / 2;

export function jointsFor(floor: FloorToArrange, piece: CabinetPiece): Joint[] {
  const held = asShown(piece, floor);
  const heights = heightsTakenBy(held);
  const { left, right } = endsOf(held);
  return neighborsOf(floor, piece).flatMap((neighbor) => {
    const ends = endsOf(neighbor);
    const isLevel = isLevelWith(heights, heightsTakenBy(neighbor));
    if (!isLevel && (!isHanging(piece) || neighbor.bottom > held.bottom)) {
      return [];
    }
    const beside = [joinEnds(left, neighbor, ends.right), joinEnds(right, neighbor, ends.left)];
    const above = [joinEnds(left, neighbor, ends.left), joinEnds(right, neighbor, ends.right)];
    return (isLevel ? beside : [...beside, ...above]).map((joint) => ({ ...joint, isFlush: isLevel }));
  });
}

function neighborsOf(floor: FloorToArrange, { id }: ArrangedPiece): ShownPiece[] {
  return floor.onShow.pieces
    .filter((piece) => piece.id !== id)
    .map((piece) => asShown(piece, floor))
    .filter(({ type }) => type === "cabinet" || APPLIANCES.has(type));
}

function endsOf(piece: ShownPiece): Ends {
  const [across, out] = [piece.width / 2, piece.depth / 2];
  const right = { across, out: -out, turn: 0 };
  return piece.type === "cabinet" && isCorner(piece.cabinet)
    ? { right, left: { across: -across, out, turn: QUARTER_TURN } }
    : { right, left: { across: -across, out: -out, turn: 0 } };
}

function joinEnds({ turn, ...end }: End, neighbor: Place, to: End): Omit<Joint, "isFlush"> {
  const rowAngle = neighbor.angle + to.turn;
  const angle = rowAngle - turn;
  const back = reachFrom(neighbor.at, neighbor.angle, to);
  return { place: { at: reachFrom(back, angle, { across: -end.across, out: -end.out }), angle }, rowAngle, turn };
}

function reachFrom(from: Spot, angle: number, { across, out }: Omit<End, "turn">): Spot {
  return away(away(from, alongAt(angle), across), facing(angle), out);
}

export function alongAt(angle: number): Spot {
  return { x: Math.cos(angle), z: -Math.sin(angle) };
}
