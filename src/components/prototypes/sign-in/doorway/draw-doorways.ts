import type { Frame, Painting } from "../playback.ts";
import { drawPartition, drawShell, drawSpill } from "./draw-room.ts";
import { drawThings } from "./draw-things.ts";
import { REST_DISTANCE, ROOM, viewOf } from "./view.ts";
import type { View } from "./view.ts";

const REST_TAKES = 5;
const WALK_TAKES = 7;
const ROOM_TAKES = REST_TAKES + WALK_TAKES;
const ROOMS_AHEAD = 5;

export const ENDLESS_DOORWAYS: Painting = {
  paint: paintRooms,
  stillAt: 0,
  isResting: (seconds) => seconds % ROOM_TAKES < REST_TAKES,
};

function paintRooms(context: CanvasRenderingContext2D, { width, height, seconds }: Frame): void {
  const view = viewOf(context, width, height, cameraAt(seconds));
  const here = Math.floor(view.camera / ROOM.depth);
  for (let room = here + ROOMS_AHEAD; room >= here; room -= 1) {
    paintRoom(view, room);
  }
}

function cameraAt(seconds: number): number {
  const walked = Math.max((seconds % ROOM_TAKES) - REST_TAKES, 0) / WALK_TAKES;
  const eased = walked ** 3 * (walked * (6 * walked - 15) + 10);
  return (Math.floor(seconds / ROOM_TAKES) + 1 + eased) * ROOM.depth - REST_DISTANCE;
}

function paintRoom(view: View, room: number): void {
  const light = lightIn(view, room);
  const partition = (room + 1) * ROOM.depth;
  const far = partition - ROOM.wall / 2;
  const near = Math.max(room * ROOM.depth + ROOM.wall / 2, view.camera);
  const lightBehind = lightIn(view, room + 1);
  if (near < far) {
    drawShell(view, { near, far, light });
  }
  drawPartition(view, partition, light, lightBehind);
  drawThings(view, room, far, light);
  drawSpill(view, partition, lightBehind);
}

function lightIn({ camera }: View, room: number): number {
  const ahead = (room * ROOM.depth - camera + 0.6) / (REST_DISTANCE + 0.6);
  const part = Math.min(Math.max(ahead, 0), 1);
  return part * part * (3 - 2 * part);
}
