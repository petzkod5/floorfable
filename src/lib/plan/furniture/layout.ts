import { footprint, overlaps, wallBox } from "../box.ts";
import type { Box } from "../box.ts";
import { distance, isShorterThan, middleOf } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import type { Plan, Room } from "../model.ts";
import type { Piece } from "./catalog.ts";
import { Ground } from "./ground.ts";
import { RoomToFurnish } from "./room-to-furnish.ts";
import type { Fixed, Placed } from "./room-to-furnish.ts";
import { spaceToUse } from "./space-to-use.ts";
import type { WallFace } from "./wall-faces.ts";
import { waysThrough } from "./ways-through.ts";

export const DOOR_CLEARANCE = 0.8;
const WINDOW_CLEARANCE = 0.4;
const FAR_FROM_DOORS = 4;
const SIGHT_WIDTH = 0.1;

export class Layout {
  private readonly placed: Placed[] = [];
  private readonly fixed: Fixed;
  private readonly ground: Ground;
  private readonly rooms = new Map<Room, RoomToFurnish>();

  constructor(plan: Plan, keepClear: Box[]) {
    this.fixed = {
      walls: plan.walls.map((wall) => wallBox(wall)),
      doors: [...waysThrough(plan).map((way) => ({ ...way, depth: way.depth + DOOR_CLEARANCE * 2 })), ...keepClear],
      windows: plan.walls.flatMap((wall) =>
        wall.openings
          .filter(({ kind }) => kind === "window")
          .map((opening) => wallBox(wall, opening, WINDOW_CLEARANCE)),
      ),
    };
    this.ground = new Ground(plan);
  }

  get pieces(): Piece[] {
    return this.placed.map(({ piece }) => piece);
  }

  tryToPlace(pieces: Piece[]): boolean {
    const boxes = pieces.map((piece) => footprint(piece));
    if (!this.ground.tryToPlace(boxes)) {
      return false;
    }
    const placed = pieces.map((piece) => ({ piece, box: footprint(piece), space: spaceToUse(piece) }));
    this.placed.push(...placed);
    for (const room of this.rooms.values()) {
      room.add(placed);
    }
    return true;
  }

  fits(piece: Piece, room: Room): boolean {
    return this.within(room).fits(piece);
  }

  isFree(box: Box, room: Room): boolean {
    return this.within(room).isFree(box);
  }

  facesOf(room: Room): WallFace[] {
    return this.within(room).faces;
  }

  isUnderWindow(piece: Piece): boolean {
    const box = footprint(piece);
    return this.fixed.windows.some((window) => overlaps(box, window));
  }

  awayFromDoors({ at }: Piece): number {
    let nearest = FAR_FROM_DOORS;
    for (const door of this.fixed.doors) {
      if (isShorterThan(nearest, door.at.x - at.x, door.at.z - at.z)) {
        nearest = distance(door.at, at);
      }
    }
    return nearest;
  }

  canSee(start: Spot, end: Spot): boolean {
    const length = distance(start, end);
    const along = { x: (end.x - start.x) / length, z: (end.z - start.z) / length };
    const sight = { at: middleOf({ start, end }), along, width: length, depth: SIGHT_WIDTH };
    return !this.fixed.walls.some((wall) => overlaps(sight, wall));
  }

  private within(room: Room): RoomToFurnish {
    const known = this.rooms.get(room);
    if (known) {
      return known;
    }
    const entered = new RoomToFurnish(room, this.fixed, this.placed);
    this.rooms.set(room, entered);
    return entered;
  }
}
