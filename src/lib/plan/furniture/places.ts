import { footprint } from "../box.ts";
import { boundsOf } from "../geometry.ts";
import type { Room } from "../model.ts";
import { away } from "../path.ts";
import { FURNITURE } from "./catalog.ts";
import type { FurnitureType, Piece } from "./catalog.ts";
import { evenSteps } from "./even-steps.ts";
import type { Layout } from "./layout.ts";
import { against, FINGER_WIDTH, pose } from "./poses.ts";
import { isSmall } from "./room-to-furnish.ts";
import type { WallFace } from "./wall-faces.ts";

export type Place = { piece: Piece; fromCorner: number; fromMiddle: number };
type Candidate = { piece: Piece; reach: number };
type Search = { spacing: number | undefined; fits: (piece: Piece) => boolean };

const SPACING_IN_SMALL_ROOMS = 0.05;

export function placesAlongWalls(layout: Layout, room: Room, type: FurnitureType): Place[] {
  const spacing = isSmall(room) ? SPACING_IN_SMALL_ROOMS : undefined;
  const fits = (piece: Piece): boolean => layout.fits(piece, room);
  return layout.facesOf(room).flatMap((face) => placesAlong(face, type, { spacing, fits }));
}

function placesAlong(face: WallFace, type: FurnitureType, { spacing, fits }: Search): Place[] {
  const { width } = FURNITURE[type];
  const first = face.from + FINGER_WIDTH + width / 2;
  const last = face.to - FINGER_WIDTH - width / 2;
  const stretches: Candidate[][] = [[]];
  for (const reach of evenSteps(first, last, spacing)) {
    const piece = against(face, reach, type);
    if (fits(piece)) {
      stretches.at(-1)?.push({ piece, reach });
    } else {
      stretches.push([]);
    }
  }
  return stretches.flatMap((stretch) => {
    const middle = ((stretch[0]?.reach ?? 0) + (stretch.at(-1)?.reach ?? 0)) / 2;
    return stretch.map(({ piece, reach }) => ({
      piece,
      fromCorner: Math.min(reach - first, last - reach),
      fromMiddle: Math.abs(reach - middle),
    }));
  });
}

export function placesBesideWalls(layout: Layout, room: Room, type: FurnitureType, space: number): Piece[] {
  const { width, depth } = FURNITURE[type];
  const reach = depth / 2 + space;
  return layout.facesOf(room).flatMap(({ origin, along, inward, from, to }) => {
    const line = away(origin, inward, FINGER_WIDTH + width / 2);
    return evenSteps(from + reach, to - reach)
      .map((step) => pose(type, away(line, along, step), Math.atan2(along.x, along.z)))
      .filter((piece) => layout.fits(piece, room))
      .filter((piece) => layout.isFree({ ...footprint(piece), depth: reach * 2 }, room));
  });
}

export function placesOnOpenFloor(layout: Layout, room: Room, type: FurnitureType, space: number): Piece[] {
  const [longest] = layout.facesOf(room).toSorted((first, second) => second.to - second.from - (first.to - first.from));
  if (!longest) {
    return [];
  }
  const square = Math.atan2(longest.inward.x, longest.inward.z);
  const [straight = [], turned = []] = [square, square + Math.PI / 2].map((angle) =>
    gridOfPieces(room, type, angle).filter(
      (piece) => hasSpaceAround(layout, room, piece, space) && layout.fits(piece, room),
    ),
  );
  return turned.length > straight.length ? turned : straight;
}

function gridOfPieces({ corners }: Room, type: FurnitureType, angle: number): Piece[] {
  const { left, right, top, bottom } = boundsOf(corners);
  const down = evenSteps(top, bottom);
  return evenSteps(left, right).flatMap((x) => down.map((z) => pose(type, { x, z }, angle)));
}

function hasSpaceAround(layout: Layout, room: Room, piece: Piece, space: number): boolean {
  const box = footprint(piece);
  return layout.isFree({ ...box, width: box.width + space * 2, depth: box.depth + space * 2 }, room);
}
