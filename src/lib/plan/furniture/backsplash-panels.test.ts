import { describe, expect, it } from "vitest";

import { around, rect } from "../../../test/homes.ts";
import { drawHome } from "../../../test/turned-homes.ts";
import { changeHome } from "../../actions/perform.ts";
import type { UndoableCall } from "../../actions/perform.ts";
import type { ArrangedPiece } from "../../arrangement.ts";
import { createSampleHome, makeHome } from "../../home/home.ts";
import type { Home } from "../../home/home.ts";
import { furnishHouse } from "../../house/furnish-house.ts";
import type { House } from "../../house/house.ts";
import { itemAt } from "../../item-at.ts";
import { FIRST_BACKSPLASH } from "./backsplashes.ts";
import { FIRST_CABINET, FIRST_STYLE, inches, refit, sizeFor } from "./cabinets.ts";
import type { CabinetType, Countertop } from "./cabinets.ts";
import type { SplashPanel } from "./catalog.ts";
import { newCabinetPiece, newPiece } from "./new-piece.ts";

type RestyleInput = Extract<UndoableCall, { name: "restyle-cabinets" }>["input"];

const [LEFT, BACK] = [-2.94, -2.44];
const TILED: Countertop = {
  material: "stone",
  color: "#e9e6df",
  edge: "square",
  backsplash: { ...FIRST_BACKSPLASH, height: "ceiling" },
};
const STOVE = { width: 0.6, depth: 0.62 };
const COUNTER = 0.9144;
const DOOR_TOP = 2.05;
const CEILING = 2.5;

function cabinetAt(type: CabinetType, width: number, id: string): ArrangedPiece {
  const size = sizeFor(type, { ...FIRST_CABINET.size, width: inches(width) });
  const cabinet = { ...refit(FIRST_CABINET, type, size), style: { ...FIRST_STYLE, countertop: TILED } };
  return { ...newCabinetPiece(cabinet), id };
}

function against(piece: ArrangedPiece, left: number, id = piece.id): ArrangedPiece {
  const { width, depth } = "size" in piece ? piece.size : STOVE;
  return { ...piece, id, at: { x: LEFT + left + width / 2, z: BACK + depth / 2 } };
}

function kitchenWith(pieces: ArrangedPiece[]): Home {
  const plan = drawHome(
    {
      walls: around(rect(0, 0, 6, 5)),
      windows: [[2, 0, 3, 0]],
      rooms: [["Kitchen", "kitchen", ...rect(0, 0, 6, 5)]],
    },
    0,
  );
  const { floors, ...sample } = createSampleHome();
  const floor = { ...itemAt(floors, 0), storey: 0, plan, arrangement: { version: 1 as const, pieces } };
  return makeHome({ ...sample, floors: [floor], roof: null });
}

function panelsIn(house: House): SplashPanel[][] {
  return itemAt(furnishHouse(house), 0).map(({ splash }) => splash?.panels ?? []);
}

function restyled(home: Home, look: Omit<RestyleInput, "floor">): Home {
  const outcome = changeHome(home, { name: "restyle-cabinets", input: { floor: 0, ...look } });
  if (outcome.refusal) {
    throw new Error(outcome.refusal.message);
  }
  return outcome.home;
}

function heightsOf(panels: SplashPanel[]): number[][] {
  return panels.map(({ bottom, top }) => [bottom, top]);
}

describe("backsplashes", () => {
  it("leave the window free, follow both walls of a corner and skip an island", () => {
    const corner = against(cabinetAt("corner-base", 36, "corner"), 0);
    const underWindow = against(cabinetAt("base", 48, "window"), 1.84);
    const island = { ...cabinetAt("base", 24, "island"), at: { x: 0, z: 0.5 } };
    const [atCorner = [], atWindow = [], onIsland] = panelsIn(kitchenWith([corner, underWindow, island]).house);

    expect(atCorner).toHaveLength(2);
    expect(atCorner.map(({ turn, width }) => [turn, width])).toStrictEqual([
      [0, inches(36)],
      [Math.PI / 2, inches(36)],
    ]);
    expect(heightsOf(atWindow)).toStrictEqual([
      [COUNTER, CEILING],
      [DOOR_TOP, CEILING],
      [COUNTER, CEILING],
    ]);
    expect(onIsland).toStrictEqual([]);
  });

  it("run on behind a stove, and change along the whole countertop from one cabinet, without losing it to a new stone", () => {
    const left = against(cabinetAt("base", 24, "left"), 3.1);
    const stove = against(newPiece("stove"), 3.1 + inches(24), "stove");
    const right = against(cabinetAt("base", 24, "right"), 3.1 + inches(24) + 0.6);
    const far = { ...cabinetAt("base", 24, "far"), at: { x: -2, z: 0.5 } };
    const home = kitchenWith([left, stove, right, far]);
    const { house } = home;
    const color = "#94a08a";
    const sage = { ...FIRST_BACKSPLASH, height: "ceiling", color };
    const tiled = restyled(home, { ids: ["right"], backsplash: { color } });
    const wooden = restyled(tiled, {
      ids: ["left"],
      style: { countertop: { material: "wood", color: "#664632", edge: "square" } },
    });

    expect(panelsIn(house).map((panels) => panels.length)).toStrictEqual([1, 1, 1, 0]);
    expect(itemAt(itemAt(panelsIn(house), 1), 0).width).toBeCloseTo(0.6, 3);
    expect(wooden).toMatchObject({
      floors: [
        {
          arrangement: {
            pieces: [
              { style: { countertop: { material: "wood", backsplash: sage } } },
              { id: "stove" },
              { style: { countertop: { material: "stone", backsplash: sage } } },
              { style: { countertop: TILED } },
            ],
          },
        },
      ],
    });
  });
});
