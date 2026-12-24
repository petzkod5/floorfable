import type { ShownPiece } from "../plan/furniture/catalog.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Plan } from "../plan/model.ts";

export function movePlan(plan: Plan, by: Spot): Plan {
  return {
    ...plan,
    walls: plan.walls.map((wall) => ({ ...wall, start: moved(wall.start, by), end: moved(wall.end, by) })),
    rooms: plan.rooms.map((room) => ({ ...room, corners: room.corners.map((corner) => moved(corner, by)) })),
    stairs: plan.stairs.map((stair) => ({ ...stair, path: stair.path.map((spot) => moved(spot, by)) })),
  };
}

export function movePieces(pieces: ShownPiece[], by: Spot): ShownPiece[] {
  return pieces.map((piece) => ({ ...piece, at: moved(piece.at, by) }));
}

export function moved({ x, z }: Spot, by: Spot): Spot {
  return { x: x + by.x, z: z + by.z };
}
