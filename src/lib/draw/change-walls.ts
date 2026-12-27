import { edgesOf } from "../plan/geometry.ts";
import type { Segment } from "../plan/geometry.ts";
import { isIndoors } from "./between-rooms.ts";
import { markByHand } from "./by-hand.ts";
import type { Drawn } from "./draw-rooms.ts";
import { SHORTEST_WALL } from "./move-wall.ts";
import { whereItMeets } from "./opening-blockers.ts";
import { crosses } from "./outlines.ts";
import type { DrawnWall, Sketch } from "./sketch.ts";
import { alongLine, lengthOf, longerThan, partOfLine, shadowOn, without } from "./spans.ts";
import type { Stretch } from "./wall-stretches.ts";
import { settleBeside, sortOne, USUAL_THICKNESS } from "./walls-around.ts";

export type WallTraits = { isOutside?: boolean | undefined; thickness?: number | undefined };

const ON_WALL = 0.3;
const SAME_WALL = 0.15;
const SHORTEST_REST = 0.1;

export function addWall(sketch: Sketch, line: Segment, traits: WallTraits): Drawn {
  const { walls, rooms, openings } = sketch;
  if (lengthOf(line) < SHORTEST_WALL) {
    return { refusal: `A wall is at least ${SHORTEST_WALL} m long.` };
  }
  const taken = walls.flatMap((wall) => shadowOn(line, wall, SAME_WALL));
  const free = without([{ from: 0, to: lengthOf(line) }], taken).filter(longerThan(SHORTEST_WALL));
  if (free.length === 0) {
    return { refusal: "There's already a wall there." };
  }
  const edges = rooms.filter((room) => isIndoors(room)).flatMap(({ corners }) => edgesOf(corners));
  const fresh = { thickness: USUAL_THICKNESS.inside, exterior: false, byHand: ["line" as const] };
  const added = free
    .flatMap((span) => settleBeside({ ...partOfLine(line, span), ...fresh }, edges, []))
    .map((wall) => withTraits(sortOne(wall, rooms), traits));
  if (openings.some((opening) => added.some((wall) => standsIn(wall, opening)))) {
    return { refusal: "That wall would end in a door, window or passage. Move it a little, or take that out first." };
  }
  return { refusal: null, sketch: { ...sketch, walls: [...walls, ...added] }, lost: 0 };
}

export function changeWall(sketch: Sketch, stretch: Stretch, traits: WallTraits): Drawn {
  const changed = withTraits({ ...stretch.wall, ...stretch.line }, traits);
  return { refusal: null, sketch: { ...sketch, walls: [...wallsWithout(sketch, stretch), changed] }, lost: 0 };
}

export function removeWall(sketch: Sketch, stretch: Stretch): Drawn {
  const openings = sketch.openings.filter((opening) => shadowOn(stretch.line, opening, ON_WALL).length === 0);
  return {
    refusal: null,
    sketch: { ...sketch, walls: wallsWithout(sketch, stretch), openings },
    lost: sketch.openings.length - openings.length,
  };
}

function wallsWithout({ walls }: Sketch, { wall, line }: Stretch): DrawnWall[] {
  const [from, to] = [alongLine(wall, line.start), alongLine(wall, line.end)];
  const rest = without([{ from: 0, to: lengthOf(wall) }], [{ from, to }]).filter(longerThan(SHORTEST_REST));
  return [...walls.filter((other) => other !== wall), ...rest.map((span) => ({ ...wall, ...partOfLine(wall, span) }))];
}

function withTraits(wall: DrawnWall, { isOutside, thickness }: WallTraits): DrawnWall {
  const exterior = isOutside ?? wall.exterior;
  const usual = exterior ? USUAL_THICKNESS.outside : USUAL_THICKNESS.inside;
  const isAsBefore = exterior === wall.exterior || (wall.byHand ?? []).includes("thickness");
  return markByHand({ ...wall, exterior, thickness: thickness ?? (isAsBefore ? wall.thickness : usual) }, [
    ...(isOutside === undefined ? [] : ["side" as const]),
    ...(thickness === undefined ? [] : ["thickness" as const]),
  ]);
}

function standsIn(wall: DrawnWall, opening: Segment): boolean {
  return whereItMeets(opening, wall).length > 0 || crosses(wall, opening);
}
