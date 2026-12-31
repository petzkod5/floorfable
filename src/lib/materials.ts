import type { FloorMaterial } from "./plan/flooring/flooring.ts";
import type { RoomKind } from "./plan/schema.ts";
import { publicUrl } from "./public-url.ts";
import type { Pieces } from "./textures/pieces.ts";

export const SURFACE_NAMES = ["oak", "tile", "concrete", "carpet", "paving", "plaster", "shingles"] as const;

export type SurfaceName = (typeof SURFACE_NAMES)[number];
export type Surface = {
  meters: number;
  roughness: number;
  reflects: number;
  isOutdoors?: boolean;
  plain: string;
  variety?: Pieces | "blend";
};

export const OAK_BOARDS: Pieces = { columns: 1, rows: 8, staggered: true };
export const FLOOR_TILES: Pieces = { columns: 5, rows: 5, staggered: false };
export const PAVERS: Pieces = { columns: 10, rows: 5, staggered: false };

export const SHINGLES: Pieces = { columns: 6, rows: 14, staggered: true };

export const SURFACES: Record<SurfaceName, Surface> = {
  oak: {
    meters: 1.7,
    roughness: 0.55,
    reflects: 0.45,
    plain: "#cda77b",
    variety: OAK_BOARDS,
  },
  tile: {
    meters: 2,
    roughness: 0.4,
    reflects: 0.65,
    plain: "#c3cdcc",
    variety: FLOOR_TILES,
  },
  concrete: {
    meters: 3,
    roughness: 0.75,
    reflects: 0.1,
    plain: "#b0b3af",
    variety: "blend",
  },
  carpet: {
    meters: 2,
    roughness: 1,
    reflects: 0,
    plain: "#c4b59f",
    variety: "blend",
  },
  paving: {
    meters: 2,
    roughness: 0.9,
    reflects: 0,
    isOutdoors: true,
    plain: "#b3a68f",
    variety: PAVERS,
  },
  plaster: {
    meters: 2,
    roughness: 0.95,
    reflects: 0,
    plain: "#f4f6f1",
  },
  shingles: {
    meters: 2,
    roughness: 0.95,
    reflects: 0,
    isOutdoors: true,
    plain: "#565d63",
  },
};

const FLOORS: Record<RoomKind, SurfaceName> = {
  living: "oak",
  dining: "oak",
  bedroom: "oak",
  hallway: "oak",
  closet: "oak",
  office: "oak",
  other: "oak",
  kitchen: "tile",
  bathroom: "tile",
  laundry: "tile",
  garage: "concrete",
  outdoor: "paving",
};

export const SURFACE_OF: Record<FloorMaterial, SurfaceName> = {
  wood: "oak",
  tile: "tile",
  concrete: "concrete",
  carpet: "carpet",
};

export const ROOM_LIGHT_URL = publicUrl("/materials/room.hdr");

export function floorFor(kind: RoomKind): SurfaceName {
  return FLOORS[kind];
}
