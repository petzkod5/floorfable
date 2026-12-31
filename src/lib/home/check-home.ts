import { gapToLine } from "../draw/spans.ts";
import { isOpenBelow } from "../house/level.ts";
import type { Level } from "../house/level.ts";
import { boundsOf, edgesOf, isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import { sidesOfFrame } from "../plan/paint/surface-rooms.ts";
import type { RoomKind } from "../plan/schema.ts";
import type { Home } from "./home.ts";
import { reachRooms } from "./reach-rooms.ts";
import { roomIdsOf } from "./room-ids.ts";
import { shorten } from "./tidy.ts";

type Problem = { floor: number | null; room: string | null; problem: string };
export type HomeCheck = { passes: boolean; problems: Problem[]; note: string };
type Least = { area: number; width: number };

const NOTE =
  "This checks ways through the home, windows and usual sizes, without the furniture. It says nothing about building rules or whether the home can stand.";
const NO_DOOR = "Nobody can get in: there's no door in an outer wall of the ground floor with room to step inside.";
const NEEDS_LIGHT = new Set<RoomKind>(["bedroom", "living", "office"]);
const GLASS_DOOR = 1.4;
const HALF_WALL = 0.08;
const LOOKS = 20;
const LEAST = new Map<RoomKind, Least>([
  ["living", { area: 10, width: 2.6 }],
  ["dining", { area: 6, width: 2.1 }],
  ["kitchen", { area: 4.5, width: 1.6 }],
  ["bedroom", { area: 7, width: 2.2 }],
  ["bathroom", { area: 1.3, width: 0.85 }],
  ["hallway", { area: 1, width: 0.85 }],
  ["office", { area: 4, width: 1.6 }],
  ["garage", { area: 14, width: 2.7 }],
]);

export function checkHome({ house }: Home): HomeCheck {
  const { hasFrontDoor, reached } = reachRooms(house);
  const problems = [
    ...(hasFrontDoor ? [] : [{ floor: house.ground.storey, room: null, problem: NO_DOOR }]),
    ...house.warnings.map((warning) => ({ floor: null, room: null, problem: shorten(warning) })),
    ...house.levels.flatMap((level) => checkFloor(level, hasFrontDoor ? reached : null)),
  ];
  return { passes: problems.length === 0, problems, note: NOTE };
}

function checkFloor(level: Level, reached: Set<Room> | null): Problem[] {
  const { rooms } = level.placed;
  const ids = roomIdsOf(rooms);
  return rooms.flatMap((room, index) => {
    if (room.kind === "outdoor" || isOpenBelow(room)) {
      return [];
    }
    const problems = [
      reached && !reached.has(room) ? "Nobody can walk here from the front door. It needs a door, or stairs." : null,
      NEEDS_LIGHT.has(room.kind) && !hasDaylight(level, index) ? "It has no window in an outer wall." : null,
      describeSize(room),
    ];
    return problems
      .filter((problem) => problem !== null)
      .map((problem) => ({ floor: level.storey, room: ids[index] ?? null, problem }));
  });
}

function hasDaylight({ placed }: Level, room: number): boolean {
  return placed.walls.some((wall) =>
    wall.openings.some(
      (opening) =>
        (opening.kind === "window" || opening.to - opening.from >= GLASS_DOOR) &&
        sidesOfFrame(wall, opening, placed).some(
          (side) => side.room === room && (side.beyond === null || side.beyond.kind === "outdoor"),
        ),
    ),
  );
}

function describeSize({ kind, area, corners }: Room): string | null {
  const least = LEAST.get(kind);
  if (!least) {
    return null;
  }
  const width = widthInside(corners);
  if (area < least.area) {
    return `It's only ${area.toFixed(1)} m². A room of this kind needs about ${least.area} m².`;
  }
  return width < least.width
    ? `It's only ${width.toFixed(1)} m across at its widest. A room of this kind needs about ${least.width} m.`
    : null;
}

function widthInside(corners: Spot[]): number {
  const { left, right, top, bottom } = boundsOf(corners);
  const edges = edgesOf(corners);
  const shares = Array.from({ length: LOOKS - 1 }, (_, look) => (look + 1) / LOOKS);
  const gaps = shares
    .flatMap((across) => shares.map((down) => ({ x: left + (right - left) * across, z: top + (bottom - top) * down })))
    .filter((spot) => isInside(spot, corners))
    .map((spot) => Math.min(...edges.map((edge) => gapToLine(edge, spot))));
  return Math.max(0, ...gaps.map((gap) => gap - HALF_WALL)) * 2;
}
