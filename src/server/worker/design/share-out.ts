import type { ChosenPiece } from "./choice.ts";
import type { Need } from "./shopping.ts";

type Line = { need: Need; places: number };
type FilledLine<Piece> = Line & { pieces: Piece[] };

export function shareOut<Piece extends ChosenPiece>(pieces: Piece[], lines: Line[]): FilledLine<Piece>[] {
  const filled = lines.map((line): FilledLine<Piece> => ({ ...line, pieces: [] }));
  for (const piece of pieces) {
    takeIn(piece, filled, new Set());
  }
  return filled;
}

function takeIn<Piece extends ChosenPiece>(
  piece: Piece,
  lines: FilledLine<Piece>[],
  tried: Set<FilledLine<Piece>>,
): boolean {
  const fitting = lines.filter((line) => isFor(line.need, piece));
  const open = fitting.find((line) => line.pieces.length < line.places);
  if (open) {
    open.pieces.push(piece);
    return true;
  }
  return fitting.some((line) => {
    if (tried.has(line)) {
      return false;
    }
    tried.add(line);
    const moved = line.pieces.findIndex((held) => takeIn(held, lines, tried));
    if (moved !== -1) {
      line.pieces[moved] = piece;
    }
    return moved !== -1;
  });
}

function isFor({ room, offers }: Need, { room: roomId, offer }: ChosenPiece): boolean {
  return room.id === roomId && offers.some(({ id }) => id === offer);
}
