import { describe, expect, it } from "vitest";

import { around, rect } from "../../../test/homes.ts";
import type { Corner } from "../../../test/homes.ts";
import { drawHome, spotIn } from "../../../test/turned-homes.ts";
import type { ArrangedPiece } from "../../arrangement.ts";
import { furnishHouse } from "../../house/furnish-house.ts";
import { buildHouse } from "../../house/house.ts";
import { FIRST_CABINET, inches, refit, sizeFor } from "./cabinets.ts";
import type { CabinetType } from "./cabinets.ts";
import type { ShownPiece } from "./catalog.ts";
import { newCabinetPiece, newPiece } from "./new-piece.ts";

type Put = { type: CabinetType | "fridge"; from: number; width?: number; back?: number; turn?: number };

const ROOM: Corner = [6, 5];
const LEAN = 0.08;
const LEANING_ROOM: Corner[] = [
  [0, 0],
  [6, 0],
  [6, 5],
  [LEAN * 5, 5],
];
const FACE = 0.06;
const SLANT = 30;
const QUARTER_TURN = Math.PI / 2;

function kitchen(puts: Put[], corners = rect(0, 0, ...ROOM), degrees = SLANT): ShownPiece[] {
  const inRoom = spotIn(ROOM, degrees);
  const pieces = puts.map(({ type, from, width = 24, back = FACE, turn = 0 }): ArrangedPiece => {
    const piece = type === "fridge" ? newPiece(type) : cabinet(type, width);
    const { depth } = piece.kind === "cabinet" ? piece.size : { depth: 0.65 };
    const across = piece.kind === "cabinet" ? piece.size.width : 0.7;
    const angle = (-degrees * Math.PI) / 180 + turn;
    return { ...piece, at: inRoom(FACE + from + across / 2, back + depth / 2), angle };
  });
  const plan = drawHome({ walls: around(corners), rooms: [["Kitchen", "kitchen", ...corners]] }, degrees);
  const house = buildHouse([{ name: "Main floor", storey: 0, plan, arrangement: { version: 1, pieces } }]);
  return furnishHouse(house).flat();
}

function cabinet(type: CabinetType, width: number): ArrangedPiece {
  return newCabinetPiece(refit(FIRST_CABINET, type, sizeFor(type, { ...FIRST_CABINET.size, width: inches(width) })));
}

function fillersIn(pieces: ShownPiece[]): string[] {
  return pieces.flatMap((piece, index) =>
    piece.type === "cabinet"
      ? (piece.fillers ?? []).map(
          ({ side, atBack, atFront }) => `${index} ${side}, ${inMillimeters(atBack)} to ${inMillimeters(atFront)} mm`,
        )
      : [],
  );
}

function inMillimeters(meters: number): number {
  return Math.round(meters * 1000);
}

describe("fillers between cabinets", () => {
  it("close the gap in a row between two corners once, until a cabinet beside it is gone", () => {
    const wide = ROOM[0] - FACE * 2;
    const row: Put[] = [
      { type: "corner-base", from: 0, width: 36 },
      { type: "corner-base", from: wide - inches(36), width: 36, turn: -QUARTER_TURN },
      ...[36, 84, 132].map((from): Put => ({ type: "base", from: inches(from), width: 48 })),
      { type: "base", from: inches(180), width: 15 },
    ];
    const pieces = kitchen(row);
    const [corner, last] = [pieces[1], pieces.at(-1)];

    expect(fillersIn(pieces)).toStrictEqual(["5 right, 13 to 13 mm"]);
    expect(corner).toMatchObject({ coveredSides: ["back", "front", "left"] });
    expect(last).toMatchObject({ width: inches(15), coveredSides: ["back", "right", "left"] });
    expect(fillersIn(kitchen(row.slice(0, -1)))).toStrictEqual([]);
  });

  it("belong to the lower cabinet, follow a leaning wall, and leave every other gap open", () => {
    const next = inches(24) + 0.05;
    const base: Put = { type: "base", from: 1 };
    const onIsland: Put = { ...base, back: 2 };
    const open: Put[][] = [
      [base, { type: "fridge", from: 1 + next }],
      [base, { type: "base", from: 1 + inches(27) }],
      [base, { type: "wall", from: 1 + next }],
      [onIsland, { ...onIsland, from: 1 + next, turn: Math.PI }],
      [onIsland, { ...onIsland, back: 2 + next, turn: Math.PI }],
    ];

    expect(
      fillersIn(
        kitchen([
          { type: "tall", from: 1 },
          { ...base, from: 1 + next },
        ]),
      ),
    ).toStrictEqual(["1 left, 50 to 50 mm"]);
    expect(fillersIn(kitchen([{ type: "base", from: 0.065 }], LEANING_ROOM, 0))).toStrictEqual(["0 left, 60 to 11 mm"]);
    expect(open.filter((puts) => fillersIn(kitchen(puts)).length > 0)).toStrictEqual([]);
  });
});
