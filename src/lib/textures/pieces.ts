import type { Strip } from "./strips.ts";
import { valueAt } from "./strips.ts";

export type Pieces = { columns: number; rows: number; staggered: boolean };
export type PieceRow = { indexes: Uint8Array; fromMiddle: { x: Strip; y: number }; toEdges: Strip };

export const SHIFT_PER_ROW = 0.382;

export function layPieces(
  { columns, rows, staggered }: Pieces,
  meters: number,
  pixels: number,
): (row: number) => PieceRow {
  const width = meters / columns;
  const depth = meters / rows;
  const laid = { indexes: new Uint8Array(pixels), fromMiddle: { x: new Float64Array(pixels), y: 0 } };
  const toEdges = new Float64Array(pixels);
  let laidRow = -1;

  function lay(pieceRow: number): void {
    const shift = staggered ? pieceRow * SHIFT_PER_ROW : 0;
    for (let column = 0; column < pixels; column++) {
      const shifted = (column + 0.5) / pixels - shift;
      const along = (shifted - Math.floor(shifted)) * columns;
      const pieceColumn = Math.floor(along);
      laid.indexes[column] = pieceRow * columns + pieceColumn;
      laid.fromMiddle.x[column] = (along - pieceColumn - 0.5) * width;
    }
    laidRow = pieceRow;
  }

  return (row) => {
    const down = ((row + 0.5) / pixels) * rows;
    const pieceRow = Math.floor(down);
    if (pieceRow !== laidRow) {
      lay(pieceRow);
    }
    laid.fromMiddle.y = (down - pieceRow - 0.5) * depth;
    measureEdges(toEdges, laid.fromMiddle, { width, depth });
    return { ...laid, toEdges };
  };
}

function measureEdges(
  toEdges: Strip,
  fromMiddle: PieceRow["fromMiddle"],
  { width, depth }: { width: number; depth: number },
): void {
  const toLongEdge = depth / 2 - Math.abs(fromMiddle.y);
  for (let column = 0; column < toEdges.length; column++) {
    toEdges[column] = Math.min(width / 2 - Math.abs(valueAt(fromMiddle.x, column)), toLongEdge);
  }
}
