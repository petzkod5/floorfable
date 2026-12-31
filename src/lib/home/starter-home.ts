import { drawRooms } from "../draw/draw-rooms.ts";
import { floorFromSketch } from "../draw/new-floor.ts";
import { placeInWall } from "../draw/place-in-wall.ts";
import { EMPTY_SKETCH } from "../draw/sketch.ts";
import type { Sketch } from "../draw/sketch.ts";
import { isDrawnHere } from "../picture.ts";
import { makeHome } from "./home.ts";
import type { Home } from "./home.ts";

export const STARTER_TITLE = "New home";
const HALF = 2.5;
const ROOM = {
  name: "First room",
  kind: "other" as const,
  corners: [
    { x: -HALF, z: -HALF },
    { x: HALF, z: -HALF },
    { x: HALF, z: HALF },
    { x: -HALF, z: HALF },
  ],
};
const DOOR = { kind: "door" as const, at: { x: 0, z: HALF }, width: 0.9 };

export function createStarterHome(): Home {
  const floor = floorFromSketch(drawStarter(), { name: "Ground floor", storey: 0, place: { x: 0, z: 0 } });
  return makeHome({
    id: crypto.randomUUID(),
    title: STARTER_TITLE,
    floors: [floor],
    roof: null,
    paint: [],
    flooring: [],
  });
}

export function isStarter({ floors }: Pick<Home, "floors">): boolean {
  return floors.every(
    ({ picture, plan: { rooms } }) => isDrawnHere(picture) && rooms.length === 1 && rooms[0]?.name === ROOM.name,
  );
}

function drawStarter(): Sketch {
  const drawn = drawRooms(EMPTY_SKETCH, [{ from: null, room: ROOM }]);
  if (drawn.refusal !== null) {
    throw new Error(drawn.refusal);
  }
  const placed = placeInWall(drawn.sketch, DOOR);
  return placed.refusal === null ? { ...drawn.sketch, openings: [placed.opening] } : drawn.sketch;
}
