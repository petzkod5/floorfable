export type Pieces = { columns: number; rows: number; staggered: boolean };
export type Piece = { index: number; fromMiddle: { x: number; y: number }; toEdge: number };

export const SHIFT_PER_ROW = 0.382;

export function pieceAt({ columns, rows, staggered }: Pieces, meters: number, x: number, y: number): Piece {
  const row = Math.floor(y * rows);
  const shifted = staggered ? x - row * SHIFT_PER_ROW : x;
  const along = (shifted - Math.floor(shifted)) * columns;
  const column = Math.floor(along);
  const width = meters / columns;
  const depth = meters / rows;
  const fromMiddle = { x: (along - column - 0.5) * width, y: (y * rows - row - 0.5) * depth };
  return {
    index: row * columns + column,
    fromMiddle,
    toEdge: Math.min(width / 2 - Math.abs(fromMiddle.x), depth / 2 - Math.abs(fromMiddle.y)),
  };
}
