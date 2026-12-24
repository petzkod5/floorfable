import type { ArrangedPiece, Arrangement } from "../../../lib/arrangement.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";

export type PieceChange = Partial<Pick<ArrangedPiece, "at" | "angle">>;

export function arrangementOf(pieces: ShownPiece[], known: Arrangement | null): Arrangement {
  const arranged = known?.pieces ?? pieces.flatMap((piece) => toArranged(piece));
  return { version: 1, pieces: arranged.map((piece, index) => ({ ...piece, id: String(index) })) };
}

export function changePiece({ version, pieces }: Arrangement, id: string, change: PieceChange): Arrangement {
  return {
    version,
    pieces: pieces.map((piece) => (piece.id === id ? { ...piece, ...change, placedBy: "person" } : piece)),
  };
}

export function removePiece({ version, pieces }: Arrangement, id: string): Arrangement {
  return { version, pieces: pieces.filter((piece) => piece.id !== id) };
}

function toArranged({ type, at, angle }: ShownPiece): ArrangedPiece[] {
  return type === "product" ? [] : [{ id: "", kind: "simple", type, at, angle, placedBy: "rules" }];
}
