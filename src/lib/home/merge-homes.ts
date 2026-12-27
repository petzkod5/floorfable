import type { ArrangedPiece } from "../arrangement.ts";
import { floorToArrange } from "../house/floor-to-arrange.ts";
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
    floors: theirs.floors.map((floor) => mergeFloor(floor.storey, known) ?? floor),
    roof: theirs.roof === base.roof ? ours.roof : theirs.roof,
    paint: mergePaint({ base: base.paint, ours: ours.paint, theirs: theirs.paint }),
  };
}

export function looksTheSame(home: Home, one: HomeContent, other: HomeContent): boolean {
  const [first, second] = [withContent(home, one), withContent(home, other)];
  return (
    first.roof === second.roof &&
    JSON.stringify(first.paint) === JSON.stringify(second.paint) &&
    first.floors.length === second.floors.length &&
    first.floors.every((floor, index) => {
      const match = second.floors[index];
      return match?.raw === floor.raw && isSame(piecesOn(first, floor.storey), piecesOn(second, floor.storey));
    })
  );
}

function mergeFloor(storey: number, { base, ours, theirs }: Versions<Home>): HomeFloor | null {
  const [before, mine, next] = [floorOf(base, storey), floorOf(ours, storey), floorOf(theirs, storey)];
  if (!next || !before || !mine || next.raw !== before.raw) {
    return next;
  }
  if (next.arrangement === null) {
    return before.arrangement === null ? { ...next, arrangement: mine.arrangement } : next;
  }
  if (next.arrangement === before.arrangement) {
    return { ...next, arrangement: mine.arrangement };
  }
  const pieces = piecesOn(ours, storey);
  const merged = mergePieces({ base: piecesOn(base, storey), ours: pieces, theirs: next.arrangement.pieces });
  return { ...next, arrangement: isSame(merged, pieces) ? mine.arrangement : { version: 1, pieces: merged } };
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
