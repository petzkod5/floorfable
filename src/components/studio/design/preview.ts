import { addUp } from "../../../lib/design/budget.ts";
import type { Design, DesignedPiece, RoomPlace } from "../../../lib/design/design.ts";
import { formatPrice } from "../../../lib/store-furniture.ts";
import type { Home } from "../home.ts";
import type { Homes } from "../use-homes.ts";

export type Preview = { design: Design; pieces: DesignedPiece[]; leftOut: DesignedPiece[]; total: string };
export type RoomPieces = RoomPlace & { name: string; pieces: DesignedPiece[] };

export const KEEP_OR_DISCARD = "A design is being previewed. The person has to keep or discard it first.";

export function previewOf(design: Design, leftOut: DesignedPiece[]): Preview {
  const pieces = design.pieces.filter((piece) => !leftOut.includes(piece));
  const total = formatPrice({ price: addUp(pieces), currency: design.currency });
  return { design, pieces, leftOut, total };
}

export function asPreview(homes: Homes, home: Home, onEdit: () => void): Homes {
  return {
    ...homes,
    home,
    isPreview: true,
    latest: () => home,
    canUndo: false,
    canRedo: false,
    edit: () => {
      onEdit();
      return { message: KEEP_OR_DISCARD, inTheWay: null };
    },
    takeFrom: onEdit,
    undo: () => null,
    redo: () => null,
  };
}

export function describePreview({ pieces, total }: Preview): string {
  return `${pieces.length} ${pieces.length === 1 ? "piece" : "pieces"}, ${total}`;
}

export function byRoom({ pieces }: Preview, home: Home): RoomPieces[] {
  const rooms = new Map<string, RoomPieces>();
  for (const piece of pieces) {
    const { storey, room } = piece;
    const key = `${storey} ${room}`;
    const known = rooms.get(key) ?? { storey, room, name: nameOf(home, piece), pieces: [] };
    rooms.set(key, { ...known, pieces: [...known.pieces, piece] });
  }
  return [...rooms.values()];
}

function nameOf({ floors }: Home, { storey, room }: RoomPlace): string {
  const floor = floors.find((one) => one.storey === storey);
  const name = floor?.plan.rooms[room]?.name ?? "Room";
  return floors.length > 1 ? `${name}, ${floor?.name ?? ""}` : name;
}
