type Priced = { price: number };

const CENTS = 100;

export function addUp(pieces: Priced[]): number {
  return pieces.reduce((sum, { price }) => sum + toCents(price), 0) / CENTS;
}

export function keepWithin<Piece extends Priced>(
  pieces: Piece[],
  most: number | null,
): { within: Piece[]; beyond: Piece[] } {
  const within: Piece[] = [];
  const beyond: Piece[] = [];
  for (const piece of pieces) {
    const isAffordable = most === null || toCents(addUp([...within, piece])) <= toCents(most);
    (isAffordable ? within : beyond).push(piece);
  }
  return { within, beyond };
}

function toCents(price: number): number {
  return Math.round(price * CENTS);
}
