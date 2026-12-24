import { centroidOf, distance } from "../../../lib/plan/geometry.ts";
import type { Room } from "../../../lib/plan/model.ts";
import type { SeenPose } from "../../stage/pose-store.ts";

export type Mark = { key: string; label: string; aside: number; meters: number | null; room: Room | null; row: number };

const SEEN = 78;
const LABEL_WIDTH = 13;
const ROWS = 2;
const POINTS = ["N", "E", "S", "W"];

export function compassMarks(pose: SeenPose, facing: number): Mark[] {
  return POINTS.map((label, index) => {
    const aside = shortest(toDegrees(pose.heading) - facing + index * 90);
    return { key: label, label, aside, meters: null, room: null, row: 0 };
  }).filter((mark) => isSeen(mark));
}

export function roomMarks(pose: SeenPose, rooms: Room[], here: Room | null): Mark[] {
  const marks = rooms
    .filter((room) => room !== here && room.kind !== "outdoor")
    .map((room) => {
      const middle = centroidOf(room.corners);
      const heading = Math.atan2(pose.x - middle.x, pose.z - middle.z);
      const aside = shortest(toDegrees(pose.heading - heading));
      return { key: room.name, label: room.name, aside, meters: distance(pose, middle), room, row: 0 };
    })
    .filter((mark) => isSeen(mark))
    .toSorted((first, second) => first.meters - second.meters);
  return placeInRows(marks);
}

export function shareOf({ aside }: Mark): number {
  return 50 + (aside / SEEN) * 50;
}

function placeInRows(marks: Mark[]): Mark[] {
  const placed: Mark[] = [];
  for (const mark of marks) {
    const row = Array.from({ length: ROWS }, (_, index) => index).find((candidate) =>
      placed.every((other) => other.row !== candidate || Math.abs(other.aside - mark.aside) > widthOf(other, mark)),
    );
    if (row !== undefined) {
      placed.push({ ...mark, row });
    }
  }
  return placed;
}

function widthOf(first: Mark, second: Mark): number {
  return LABEL_WIDTH + (first.label.length + second.label.length) * 0.75;
}

function isSeen({ aside }: { aside: number }): boolean {
  return Math.abs(aside) < SEEN;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

function shortest(degrees: number): number {
  return degrees - 360 * Math.round(degrees / 360);
}
