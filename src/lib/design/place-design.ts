import type { ArrangedPiece, Arrangement } from "../arrangement.ts";
import { floorToArrange } from "../house/floor-to-arrange.ts";
import type { House } from "../house/house.ts";
import type { Level } from "../house/level.ts";
import { placeOf } from "../plan/furniture/arrange.ts";
import type { FurnitureType } from "../plan/furniture/catalog.ts";
import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { DesignedPiece, DesignScope, RoomPlace } from "./design.ts";
import { DesignedFloor } from "./designed-floor.ts";

export type Refused = { piece: DesignedPiece; because: string };
export type PlacedDesign = { arrangements: Map<number, Arrangement>; placed: DesignedPiece[]; refused: Refused[] };
type Options = Pick<DesignScope, "startOver"> & { mayNudge: boolean };

const FITTINGS = new Set<FurnitureType | ArrangedPiece["kind"]>([
  "cabinet",
  "appliance",
  "fitted-shower",
  "fridge",
  "counter",
  "drawers",
  "sink",
  "stove",
  "bathtub",
  "shower",
  "toilet",
  "washbasin",
  "washer",
  "dryer",
]);
const NUDGE = 0.1;
const MOST_NUDGES = 3;
const NUDGES = findNudges();
const NO_NUDGE = NUDGES.slice(0, 1);

export function placeDesign(house: House, pieces: DesignedPiece[], options: Options): PlacedDesign {
  const once = placeOnce(house, pieces, options);
  if (once.placed.length === 0 || countRooms(once.placed) === countRooms(pieces)) {
    return once.placed.length === 0 ? { ...once, arrangements: new Map() } : once;
  }
  const again = placeDesign(house, once.placed, options);
  return { ...again, refused: [...once.refused, ...again.refused] };
}

export function keptOn(house: House, level: Level, rooms: Set<number>, startOver: boolean): ArrangedPiece[] {
  const floor = floorToArrange(house, level);
  return floor.onShow.pieces.filter((piece) => {
    const { at } = placeOf(piece, floor);
    const room = level.placed.rooms.findIndex(({ corners }) => isInside(at, corners));
    return !rooms.has(room) || staysPut(piece, startOver);
  });
}

function staysPut(piece: ArrangedPiece, startOver: boolean): boolean {
  const isFitting = FITTINGS.has(piece.kind === "simple" ? piece.type : piece.kind);
  return isFitting || (piece.placedBy === "person" && !startOver);
}

function placeOnce(house: House, pieces: DesignedPiece[], { startOver, mayNudge }: Options): PlacedDesign {
  const floors = new Map<number, DesignedFloor>();
  for (const level of house.levels) {
    const rooms = new Set(pieces.filter(({ storey }) => storey === level.storey).map(({ room }) => room));
    if (rooms.size > 0) {
      floors.set(level.storey, new DesignedFloor(house, level, keptOn(house, level, rooms, startOver)));
    }
  }
  const placed: DesignedPiece[] = [];
  const refused: Refused[] = [];
  for (const piece of pieces) {
    const outcome = settle(floors.get(piece.storey), piece, mayNudge ? NUDGES : NO_NUDGE);
    if (typeof outcome === "string") {
      refused.push({ piece, because: outcome });
    } else {
      placed.push(outcome);
    }
  }
  const arrangements = new Map([...floors].map(([storey, floor]) => [storey, floor.arrangement] as const));
  return { arrangements, placed, refused };
}

function settle(floor: DesignedFloor | undefined, designed: DesignedPiece, nudges: Spot[]): DesignedPiece | string {
  let firstProblem: string | null = null;
  for (const by of nudges) {
    const { at } = designed.piece;
    const piece = { ...designed.piece, at: { x: at.x + by.x, z: at.z + by.z } };
    const problem = floor ? floor.tryToPlace(piece, designed.room) : "That floor isn't in the home";
    if (problem === null) {
      return { ...designed, piece };
    }
    firstProblem ??= problem;
  }
  return firstProblem ?? "That doesn't fit";
}

function countRooms(places: RoomPlace[]): number {
  return new Set(places.map(({ storey, room }) => `${storey} ${room}`)).size;
}

function findNudges(): Spot[] {
  const steps = Array.from({ length: MOST_NUDGES * 2 + 1 }, (_, index) => (index - MOST_NUDGES) * NUDGE);
  return steps
    .flatMap((x) => steps.map((z) => ({ x, z })))
    .toSorted((one, other) => Math.hypot(one.x, one.z) - Math.hypot(other.x, other.z));
}
