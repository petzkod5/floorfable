import { describe, expect, it } from "vitest";

import { manyPlants } from "../../test/arrangements.ts";
import { inFeet, levelsOf, sampleHouse } from "../../test/sample-house.ts";
import { singleRoom, spotIn } from "../../test/turned-homes.ts";
import type { ArrangedPiece, Arrangement } from "../arrangement.ts";
import { itemAt } from "../item-at.ts";
import { arrange, misplacedOn, placeOf, refusalAt } from "../plan/furniture/arrange.ts";
import type { FloorToArrange, FurnitureEdit } from "../plan/furniture/arrange.ts";
import type { FurnitureType, ShownPiece } from "../plan/furniture/catalog.ts";
import { describeRefusal } from "../plan/furniture/describe-arranging.ts";
import { snapToWall } from "../plan/furniture/snap-to-wall.ts";
import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { floorToArrange } from "./floor-to-arrange.ts";
import { furnishHouse } from "./furnish-house.ts";
import { buildHouse, rearrange } from "./house.ts";

const house = sampleHouse();
const { main, upstairs } = levelsOf(house);

function firstOf(type: FurnitureType, { onShow }: FloorToArrange): ArrangedPiece {
  return itemAt(
    onShow.pieces.filter((piece) => piece.kind === "simple" && piece.type === type),
    0,
  );
}

function arranged(floor: FloorToArrange, edit: FurnitureEdit): Arrangement {
  const result = arrange(floor, edit);
  if (result.refusal || !result.arrangement) {
    throw new Error(`The edit was refused: ${result.refusal?.because ?? "nothing left"}`);
  }
  return result.arrangement;
}

function wordsAt(floor: FloorToArrange, type: FurnitureType, at: Spot, angle = 0): string | null {
  const piece = firstOf(type, floor);
  const refusal = refusalAt(floor, piece, { at, angle });
  return refusal && describeRefusal(refusal, piece, "m");
}

function slantedRoom(pieces: ArrangedPiece[]): FloorToArrange {
  const plan = singleRoom("living", [5, 4], 30);
  const home = buildHouse([{ name: "Main floor", storey: 0, plan, arrangement: { version: 1, pieces } }]);
  return floorToArrange(home, home.ground);
}

function simple(type: FurnitureType, x: number, z: number, angle = -Math.PI / 6): ArrangedPiece {
  return { id: `${type} ${x}`, kind: "simple", type, at: spotIn([5, 4], 30)(x, z), angle, placedBy: "designer" };
}

function shapeOf({ type, angle, width, depth, height }: ShownPiece): unknown[] {
  return [type, angle, width, depth, height];
}

function product(category: string, [width, depth]: [number, number], x: number, z: number): ArrangedPiece {
  return {
    ...simple("sofa", x, z),
    id: category,
    kind: "product",
    productId: `shop:${category}`,
    optionId: `shop:${category}:blue`,
    title: `Blue ${category}`,
    size: { width, depth, height: 0.8 },
    look: { category, color: null },
  };
}

function place(on: FloorToArrange, piece: ArrangedPiece): FurnitureEdit {
  return { kind: "add", piece, ...placeOf(piece, on) };
}

function swapFor(depth: number): FurnitureEdit {
  return { kind: "swap", id: "sofa 2.5", piece: product("sofa", [2.2, depth], 0, 0) };
}

describe("arranging the furniture of a floor", () => {
  it("takes over all the furniture on show at the first change, without moving any of it", () => {
    const floors = house.levels.map((level) => floorToArrange(house, level));
    const next = rearrange(
      house,
      floors.map((floor) => ({
        arrangement: arranged(floor, { kind: "remove", id: itemAt(floor.onShow.pieces, -1).id }),
      })),
    );
    const before = furnishHouse(house).flatMap((pieces) => pieces.slice(0, -1));
    const after = furnishHouse(next).flat();
    const gaps = after.map(({ at }, index) => distance(at, itemAt(before, index).at));

    expect(after.map((piece) => shapeOf(piece))).toStrictEqual(before.map((piece) => shapeOf(piece)));
    expect(Math.max(...gaps)).toBeLessThan(1e-9);
    expect(floors.flatMap((floor) => [...misplacedOn(floor)])).toStrictEqual([]);
  });

  it("marks only the piece that moved as placed by a person, and keeps its place in the floor's own plan", () => {
    const floor = floorToArrange(house, upstairs);
    const plant = firstOf("plant", floor);
    const at = inFeet(20, 9);
    const { pieces } = arranged(floor, { kind: "move", id: plant.id, at, angle: 1 });
    const moved = itemAt(pieces, floor.onShow.pieces.indexOf(plant));

    expect(moved).toMatchObject({ id: plant.id, type: "plant", angle: 1, placedBy: "person" });
    expect(distance(moved.at, { x: at.x - upstairs.shift.x, z: at.z - upstairs.shift.z })).toBeLessThan(1e-9);
    expect(upstairs.shift.x).not.toBe(0);
    expect(pieces.filter((piece) => piece !== moved)).toStrictEqual(
      floor.onShow.pieces.filter((piece) => piece !== plant),
    );
  });

  it("adds a new piece after the others, as placed by a person, and refuses it where it can't stand", () => {
    const floor = slantedRoom([simple("sofa", 2.5, 1)]);
    const addAt = (x: number, z: number): FurnitureEdit => ({
      kind: "add",
      piece: simple("plant", 0, 0),
      at: placeOf(simple("plant", x, z), floor).at,
      angle: 1,
    });

    expect(arranged(floor, addAt(4, 3)).pieces).toMatchObject([
      simple("sofa", 2.5, 1),
      { id: "plant 0", at: simple("plant", 4, 3).at, angle: 1, placedBy: "person" },
    ]);
    expect(arrange(floor, addAt(2.5, 1)).refusal).toMatchObject({ because: "piece" });
  });

  it("places a product at its own size, and lets a rug lie under the furniture but not on another rug", () => {
    const floor = slantedRoom([simple("sofa", 2.5, 1)]);
    const other = { ...product("rug", [1, 1], 2, 2), id: "other rug" };
    const rug = product("rug", [3, 2], 2.5, 1.5);
    const withRug = slantedRoom(arranged(floor, place(floor, rug)).pieces);

    expect(withRug.onShow.pieces[1]).toStrictEqual({ ...rug, placedBy: "person" });
    expect(arrange(floor, place(floor, product("sofa", [2, 0.9], 2.5, 1.5))).refusal).toMatchObject({
      because: "piece",
    });
    expect(arrange(withRug, place(withRug, other)).refusal).toMatchObject({
      because: "piece",
    });
  });

  it("swaps a piece for a product against the same wall, and keeps the old piece where the new one can't stand", () => {
    const floor = slantedRoom([simple("sofa", 2.5, 0.6), simple("plant", 2.5, 2.5)]);
    const { at } = simple("sofa", 2.5, 0.6 + (1 - 0.86) / 2);
    const { pieces } = arranged(floor, swapFor(1));

    expect(pieces[0]).toMatchObject({
      id: "sofa 2.5",
      productId: "shop:sofa",
      size: { depth: 1 },
      angle: -Math.PI / 6,
    });
    expect(distance(itemAt(pieces, 0).at, at)).toBeLessThan(1e-9);
    expect(pieces[1]).toStrictEqual(floor.onShow.pieces[1]);
    expect(arrange(floor, swapFor(3)).refusal).toMatchObject({ because: "piece" });
  });

  it.each([
    ["a wall", main, inFeet(56, 20), "That overlaps a wall"],
    ["another piece", main, inFeet(3, 20), "That overlaps the sofa"],
    ["the stairs", main, inFeet(15.8, 20), "That overlaps the stairs"],
    ["the opening for the stairs", upstairs, inFeet(15.8, 18), "That covers the opening for the stairs"],
    ["a place partly out of the floor", main, inFeet(12.3, 31), "There's no floor there"],
  ])("refuses %s", (_, level, at, words) => {
    expect(wordsAt(floorToArrange(house, level), "plant", at)).toBe(words);
  });

  it("allows doorways, windows, the porch, and pieces side by side along a slanted wall", () => {
    const ground = floorToArrange(house, main);
    const slanted = slantedRoom([simple("sofa", 2.5, 1), simple("counter", 1, 2.5), simple("fridge", 1.65, 2.5)]);
    const { at, angle } = snapToWall(slanted, firstOf("sofa", slanted), placeOf(simple("sofa", 2.5, 0.8), slanted));

    expect([
      wordsAt(ground, "plant", inFeet(8, 14)),
      wordsAt(ground, "plant", inFeet(8, 26.8)),
      wordsAt(ground, "armchair", inFeet(20, 31)),
      wordsAt(slanted, "sofa", at, angle),
      ...misplacedOn(slanted),
    ]).toStrictEqual([null, null, null, null]);
    expect(wordsAt(slanted, "sofa", at, angle + 0.2)).toBe("That overlaps a wall");
  });

  it("lets a piece stand in an outer door, but not in front of it where there's no floor", () => {
    const floor = slantedRoom([simple("plant", 2.5, 2)]);
    const inDoor = (out: number): string | null =>
      wordsAt(floor, "plant", spotIn([5, 4], 30)(0.6, 4 + out), -Math.PI / 6);

    expect(inDoor(0)).toBeNull();
    expect(inDoor(0.3)).toBe("There's no floor there");
  });

  it("leaves a piece in a bad place alone until it is taken out, and lets the others change", () => {
    const floor = slantedRoom([simple("sofa", 2.5, 0.1), simple("armchair", 2, 2.5), simple("plant", 4, 3)]);
    const sofa = firstOf("sofa", floor);
    const moveTo = (id: string, x: number, z: number): FurnitureEdit => ({
      kind: "move",
      id,
      ...placeOf(simple("sofa", x, z), floor),
    });

    expect([...misplacedOn(floor)]).toStrictEqual([sofa.id]);
    expect(arranged(floor, moveTo("plant 4", 4, 2)).pieces).toContain(sofa);
    expect(arrange(floor, moveTo(sofa.id, 2, 2.4)).refusal).toMatchObject({ because: "piece" });
    expect(arrange(floor, { kind: "turn", id: sofa.id, angle: 0 }).refusal).toStrictEqual({ because: "wall" });
    expect(arrange(floor, moveTo(sofa.id, 2.5, 1)).refusal).toBeNull();
    expect(arranged(floor, { kind: "remove", id: sofa.id }).pieces).not.toContain(sofa);
  });

  it("never makes an arrangement that is too big to save", () => {
    const { pieces } = manyPlants(502);

    const full = slantedRoom(pieces.slice(0, 500));
    const oneMore = { kind: "add", ...placeOf(itemAt(pieces, 0), full), piece: itemAt(pieces, 501) } as const;

    expect(arrange(slantedRoom(pieces), { kind: "remove", id: "plant 0" }).refusal).toStrictEqual({
      because: "too-many",
    });
    expect(arrange(full, oneMore).refusal).toStrictEqual({ because: "too-many" });
  });
});
