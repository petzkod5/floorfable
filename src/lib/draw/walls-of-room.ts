import { itemAt } from "../item-at.ts";
import { edgesOf, isInside, middleOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { DrawnRoom, Sketch } from "./sketch.ts";
import { lengthOf, longerThan, partOfLine, shadowOn, without } from "./spans.ts";
import type { Span } from "./spans.ts";

export type RoomWall = { label: string; at: Spot };

const BESIDE = 0.3;
const SHORTEST = 0.7;

export function wallsOfRoom({ rooms }: Pick<Sketch, "rooms">, index: number): RoomWall[] {
  const { corners } = itemAt(rooms, index);
  const others = rooms.filter((_, place) => place !== index);
  return edgesOf(corners).flatMap((edge) => {
    const shared = others.flatMap((other) => sharedWith(edge, other));
    const taken = shared.map(({ span }) => span);
    const outside = without([{ from: 0, to: lengthOf(edge) }], taken).map((span) => ({ name: null, span }));
    const side = sideOf(edge, corners);
    return [...shared, ...outside]
      .filter(({ span }) => longerThan(SHORTEST)(span))
      .map(({ name, span }) => ({
        label: name === null ? `${side}, outside` : `${side}, to ${name}`,
        at: middleOf(partOfLine(edge, span)),
      }));
  });
}

function sideOf(edge: Segment, corners: Spot[]): string {
  const length = lengthOf(edge);
  const across = { x: (edge.end.z - edge.start.z) / length, z: (edge.start.x - edge.end.x) / length };
  const isOut = !isInside(away(middleOf(edge), across, BESIDE), corners);
  const [x, z] = isOut ? [across.x, across.z] : [-across.x, -across.z];
  if (Math.abs(x) > Math.abs(z)) {
    return x > 0 ? "Right" : "Left";
  }
  return z > 0 ? "Bottom" : "Top";
}

function sharedWith(edge: Segment, { name, corners }: DrawnRoom): { name: string; span: Span }[] {
  const spans = edgesOf(corners).flatMap((other) => shadowOn(edge, other, BESIDE));
  return spans.map((span) => ({ name, span }));
}
