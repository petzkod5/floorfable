import { boxAround, footprint, isBoxInside, outlineOf, overlaps } from "../box.ts";
import type { Box, Outline } from "../box.ts";
import { boundsOf } from "../geometry.ts";
import type { Room } from "../model.ts";
import type { Piece } from "./catalog.ts";
import { mayShareSpace, spaceToUse } from "./space-to-use.ts";
import { findWallFaces } from "./wall-faces.ts";
import type { WallFace } from "./wall-faces.ts";

export type Placed = { piece: Piece; box: Box; space: Box | null };
export type Fixed = { walls: Box[]; doors: Box[]; windows: Box[] };

export const TALL = 1;
const FURTHEST_USE = 1.25;

export class RoomToFurnish {
  readonly faces: WallFace[];
  private readonly outline: Outline;
  private readonly reach: Box;
  private readonly fixed: Fixed;
  private readonly placed: Placed[] = [];

  constructor(room: Room, { walls, doors, windows }: Fixed, placed: Placed[]) {
    this.faces = findWallFaces(room, walls);
    this.outline = outlineOf(room.corners);
    this.reach = boxAround(boundsOf(room.corners), FURTHEST_USE);
    this.fixed = { walls: this.nearby(walls), doors: this.nearby(doors), windows: this.nearby(windows) };
    this.add(placed);
  }

  add(placed: Placed[]): void {
    this.placed.push(
      ...placed.filter(
        ({ box, space }) => overlaps(box, this.reach) || (space !== null && overlaps(space, this.reach)),
      ),
    );
  }

  fits(piece: Piece): boolean {
    const box = footprint(piece);
    const { doors, windows } = this.fixed;
    const isUnderWindow = (): boolean => windows.some((window) => overlaps(box, window));
    if (doors.some((door) => overlaps(box, door)) || !isBoxInside(box, this.outline) || !this.isFree(box)) {
      return false;
    }
    if (this.isInSpaceOfOthers(piece, box) || (piece.height > TALL && isUnderWindow())) {
      return false;
    }
    const space = spaceToUse(piece);
    return space === null || this.isFree(space, piece);
  }

  isFree(box: Box, owner?: Piece): boolean {
    const isShared = (other: Piece): boolean => owner !== undefined && mayShareSpace(other, owner);
    return (
      !this.fixed.walls.some((wall) => overlaps(box, wall)) &&
      !this.placed.some((other) => overlaps(box, other.box) && !isShared(other.piece))
    );
  }

  private isInSpaceOfOthers(piece: Piece, box: Box): boolean {
    return this.placed.some(
      (other) => other.space !== null && overlaps(box, other.space) && !mayShareSpace(piece, other.piece),
    );
  }

  private nearby(boxes: Box[]): Box[] {
    return boxes.filter((box) => overlaps(box, this.reach));
  }
}
