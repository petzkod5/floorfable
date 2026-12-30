import type { ArrangedPiece, Arrangement } from "../arrangement.ts";
import { floorToArrange } from "../house/floor-to-arrange.ts";
import { mergeAreas } from "../plan/flooring/areas.ts";
import { finishAt, haveSameFlooring, isSameFinish, layFloor, roomFloorsIn } from "../plan/flooring/flooring.ts";
import type { LaidFloor } from "../plan/flooring/flooring.ts";
import { addCoat, colorAt } from "../plan/paint/coats.ts";
import type { Coat } from "../plan/paint/coats.ts";
import type { Home, HomeContent, HomeFloor } from "./home.ts";
import { withContent } from "./home.ts";

type Versions<Part> = { base: Part; ours: Part; theirs: Part };
type Pieces = ArrangedPiece[];

export function mergeContent(home: Home, { base, ours, theirs }: Versions<HomeContent>): HomeContent {
  const known = {
    base: withContent(home, base),
    ours: withContent(home, ours),
    theirs: withContent(home, theirs),
  };
  return {
    floors: mergeFloors(known),
    roof: theirs.roof === base.roof ? ours.roof : theirs.roof,
    paint: mergePaint({ base: base.paint, ours: ours.paint, theirs: theirs.paint }),
    flooring: mergeFlooring({ base: base.flooring, ours: ours.flooring, theirs: theirs.flooring }),
  };
}

export function looksTheSame(home: Home, one: HomeContent, other: HomeContent): boolean {
  const [first, second] = [withContent(home, one), withContent(home, other)];
  return (
    first.roof === second.roof &&
    JSON.stringify(first.paint) === JSON.stringify(second.paint) &&
    haveSameFlooring(first.flooring, second.flooring) &&
    first.floors.length === second.floors.length &&
    first.floors.every((floor, index) => {
      const match = second.floors[index];
      return match?.raw === floor.raw && isSame(piecesOn(first, floor.storey), piecesOn(second, floor.storey));
    })
  );
}

function mergeFloors(known: Versions<Home>): HomeFloor[] {
  const storeys = new Set([...known.theirs.floors, ...known.ours.floors].map(({ storey }) => storey));
  const floors = [...storeys].flatMap((storey) => mergeFloor(storey, known) ?? []);
  return floors.length > 0 ? floors : known.theirs.floors;
}

function mergeFloor(storey: number, known: Versions<Home>): HomeFloor | null {
  const before = floorOf(known.base, storey);
  const mine = floorOf(known.ours, storey);
  const next = floorOf(known.theirs, storey);
  if (!before) {
    return next ?? mine;
  }
  if (!next || next.raw !== before.raw) {
    return next;
  }
  return mine && { ...mine, arrangement: mergeArrangement(storey, known) };
}

function mergeArrangement(storey: number, { base, ours, theirs }: Versions<Home>): Arrangement | null {
  const mine = floorOf(ours, storey)?.arrangement ?? null;
  const next = floorOf(theirs, storey)?.arrangement ?? null;
  if (next === (floorOf(base, storey)?.arrangement ?? null)) {
    return mine;
  }
  if (next === null) {
    return null;
  }
  const pieces = piecesOn(ours, storey);
  const merged = mergePieces({ base: piecesOn(base, storey), ours: pieces, theirs: next.pieces });
  return isSame(merged, pieces) ? mine : { version: 1, pieces: merged };
}

function mergePieces({ base, ours, theirs }: Versions<Pieces>): Pieces {
  const [before, mine, next] = [byId(base), byId(ours), byId(theirs)];
  const kept = ours.flatMap((piece) => {
    const known = before.get(piece.id);
    const latest = next.get(piece.id);
    if (!latest) {
      return known ? [] : [piece];
    }
    return [isSame(latest, known) ? piece : latest];
  });
  return [...kept, ...theirs.filter(({ id }) => !mine.has(id) && !before.has(id))];
}

function mergePaint({ base, ours, theirs }: Versions<Coat[]>): Coat[] {
  let coats = ours;
  for (const coat of theirs) {
    const color = colorAt(theirs, coat);
    coats = color === colorAt(base, coat) ? coats : addCoat(coats, { ...coat, color });
  }
  return coats;
}

function mergeFlooring({ base, ours, theirs }: Versions<LaidFloor[]>): LaidFloor[] {
  let flooring: LaidFloor[] = roomFloorsIn(ours);
  for (const place of roomFloorsIn([...base, ...theirs])) {
    const finish = finishAt(theirs, place);
    flooring = isSameFinish(finish, finishAt(base, place)) ? flooring : layFloor(flooring, place, finish);
  }
  return [...flooring, ...mergeAreas({ base, ours, theirs })];
}

function piecesOn({ house }: Home, storey: number): Pieces {
  const level = house.levels.find((one) => one.storey === storey);
  return level ? floorToArrange(house, level).onShow.pieces : [];
}

function floorOf({ floors }: Home, storey: number): HomeFloor | null {
  return floors.find((floor) => floor.storey === storey) ?? null;
}

function byId(pieces: Pieces): Map<string, ArrangedPiece> {
  return new Map(pieces.map((piece) => [piece.id, piece]));
}

function isSame(one: unknown, other: unknown): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}
