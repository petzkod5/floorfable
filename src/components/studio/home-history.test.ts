import { describe, expect, it } from "vitest";

import { performAction } from "../../lib/actions/perform.ts";
import type { ArrangedPiece } from "../../lib/arrangement.ts";
import type { DesignedPiece } from "../../lib/design/design.ts";
import { makeHome } from "../../lib/home/home.ts";
import { surfaceId } from "../../lib/home/paint-surfaces.ts";
import { asReadFloor, putFloorIn } from "../../lib/home/read-floors.ts";
import { floorToArrange } from "../../lib/house/floor-to-arrange.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { Picture } from "../../lib/picture.ts";
import type { FurnitureEdit } from "../../lib/plan/furniture/arrange.ts";
import { ceilingOf } from "../../lib/plan/paint/ceilings.ts";
import type { Pixel, RawPlan } from "../../lib/plan/schema.ts";
import { addingWaiting } from "./add-waiting.ts";
import { addStepOfMessage, editHome, openHome, redoStep, undoStep } from "./home-history.ts";
import type { HomeEdit, HomeHistory } from "./home-history.ts";
import { createSampleHome, joinFloors, keepShown, putContentIn, storeysToRead } from "./home.ts";
import type { Building, Home, HomeFloor } from "./home.ts";
import { editFor } from "./plan/arrange-on.ts";

function edited(before: HomeHistory, edit: HomeEdit): HomeHistory {
  const { history, refusal } = editHome(before, edit);

  expect(refusal).toBeNull();

  return history;
}

function paint({ storey, plan }: HomeFloor): HomeEdit {
  const surfaces = [surfaceId(ceilingOf(itemAt(plan.rooms, 0)).at)];
  return { name: "paint", input: { floor: storey, surfaces, color: "#aa0000" } };
}

function readAgain(picture: Picture, floor: HomeFloor): HomeEdit {
  return { name: "replace-reading", input: { picture, reading: asReadFloor(floor) } };
}

function rearrangeUpstairs(edit: FurnitureEdit): HomeEdit {
  return editFor(1, edit);
}

function nudge({ x, y }: Pixel): Pixel {
  return { x: x + 10, y: y - 20 };
}

function redrawn(raw: RawPlan): RawPlan {
  return {
    ...raw,
    dimensions: raw.dimensions.map((dimension) => ({ ...dimension, meters: dimension.meters * 2 })),
    walls: raw.walls.map((wall) => ({ ...wall, start: nudge(wall.start), end: nudge(wall.end) })),
  };
}

describe("undoing changes to the furniture", () => {
  it("goes back and forth, puts it all back in one step, and leaves the other floors as they are", () => {
    const start = openHome(createSampleHome());
    const { floors, house } = start.home;
    const changed = edited(start, rearrangeUpstairs({ kind: "remove", id: "plant-3" }));
    const back = edited(changed, rearrangeUpstairs({ kind: "put-back" }));

    expect(changed.home.floors.filter((floor, index) => floor !== floors[index])).toHaveLength(1);
    expect(changed.home.house.levels.filter((level, index) => level !== house.levels[index])).toHaveLength(1);
    expect(undoStep(changed).home).toStrictEqual(start.home);
    expect(redoStep(undoStep(changed)).home).toStrictEqual(changed.home);
    expect(back.home).toStrictEqual(start.home);
    expect(undoStep(back).home).toStrictEqual(changed.home);
    expect(edited(back, rearrangeUpstairs({ kind: "put-back" })).past).toHaveLength(2);
  });
});

function byAssistant(before: HomeHistory, name: string, input: object): HomeHistory {
  const { home } = before;
  const outcome = performAction({ home, view: { units: "m", sun: { on: false, settings: null } } }, name, input);

  expect(outcome.kind).toBe("changed");

  const { opened } = { opened: { home }, ...outcome };
  return addStepOfMessage(before, keepShown(home, opened.home), { words: name, storey: 1, message: "one" });
}

function piecesUpstairs({ home: { house } }: HomeHistory): Map<string, string> {
  const { pieces } = floorToArrange(house, itemAt(house.levels, 2)).onShow;
  return new Map(pieces.map(({ id, at }) => [id, JSON.stringify(at)]));
}

describe("undoing a change to a wall", () => {
  it("brings back exactly the old plan in one step", () => {
    const start = openHome(createSampleHome());
    const push = { floor: 0, at: { x: -5.54, z: -4 }, by: { x: -2, z: 0 } };
    const moved = edited(start, { name: "move-wall", input: push });
    const back = undoStep(moved);

    expect(moved.home.floors).not.toStrictEqual(start.home.floors);
    expect(moved.past).toHaveLength(1);
    expect(back.home.floors).toStrictEqual(start.home.floors);
    expect(back.home.house).toStrictEqual(start.home.house);
  });
});

describe("undoing what the assistant did for one message", () => {
  it("takes back all of it in one step, also when the person changed things in between, and keeps theirs", () => {
    const start = openHome(createSampleHome());
    const before = piecesUpstairs(start);
    const [first = "", second = "", third = ""] = [...before.keys()];
    const removed = byAssistant(start, "remove-furniture", { floor: 1, id: first });
    const byHand = edited(
      edited(removed, rearrangeUpstairs({ kind: "remove", id: second })),
      paint(itemAt(start.home.floors, 1)),
    );
    const all = byAssistant(byHand, "remove-furniture", { floor: 1, id: third });
    const undone = undoStep(all);

    expect([...piecesUpstairs(all).keys()]).not.toContain(first);
    expect(undone.home.paint).toStrictEqual(byHand.home.paint);
    expect(new Set(piecesUpstairs(undone).keys())).toStrictEqual(
      new Set([...before.keys()].filter((id) => id !== second)),
    );
    expect(piecesUpstairs(redoStep(undone))).toStrictEqual(piecesUpstairs(all));
    expect(undoStep(undoStep(undone)).home).toStrictEqual(start.home);
  });

  it("takes away a piece it added even if the person moved it, and leaves no empty step behind", () => {
    const start = openHome(createSampleHome());
    const upstairs = itemAt(start.home.house.levels, 2);
    const { id: first, at, angle } = itemAt(floorToArrange(start.home.house, upstairs).onShow.pieces, 0);
    const removed = byAssistant(start, "remove-furniture", { floor: 1, id: first });
    const added = byAssistant(removed, "add-furniture", {
      floor: 1,
      item: { kind: "simple", type: "plant" },
      at: { x: at.x + upstairs.shift.x, z: at.z + upstairs.shift.z },
      angle,
    });
    const isNew = (one: string): boolean => !piecesUpstairs(start).has(one);
    const id = itemAt(
      [...piecesUpstairs(added).keys()].filter((one) => isNew(one)),
      0,
    );
    const moved = edited(added, rearrangeUpstairs({ kind: "turn", id, angle: 1 }));
    const all = byAssistant(moved, "rename-home", { title: "Ours" });
    const more = byAssistant(all, "change-roof", { shape: "flat" });

    expect(more.past).toHaveLength(1);
    expect(undoStep(more).home.floors).toStrictEqual(start.home.floors);
  });
});

describe("undoing a new reading", () => {
  it("puts back all that a new reading replaced, also when it finishes after an undo", () => {
    const home = createSampleHome();
    const main = itemAt(home.floors, 1);
    const arranged: HomeFloor = { ...main, arrangement: { version: 1, pieces: [] } };
    const reread: HomeFloor = { ...main, picture: { id: crypto.randomUUID() } };
    const mine = edited(openHome(putContentIn(home, putFloorIn(home, arranged))), paint(main));

    const upstairs = edited(mine, paint(itemAt(home.floors, 2)));
    const read = edited(undoStep(upstairs), readAgain(main.picture, reread));
    const undone = undoStep(read);

    expect(read.home.paint).toStrictEqual([]);
    expect(read.home.floors[1]).toStrictEqual({ ...arranged, picture: reread.picture });
    expect(undone.home).toStrictEqual(mine.home);
    expect(redoStep(undone).home).toStrictEqual(read.home);
  });
});

describe("a floor that arrives later", () => {
  it("leaves the furniture and the paint of the others alone", () => {
    const sample = createSampleHome();
    const others = sample.floors.slice(1);
    const late: HomeFloor = { ...itemAt(sample.floors, 0), picture: { id: crypto.randomUUID() } };
    const start = openHome(makeHome({ ...sample, floors: others }));
    const moved = edited(start, rearrangeUpstairs({ kind: "remove", id: "plant-3" }));
    const changed = edited(moved, paint(itemAt(others, 0)));
    const joined = edited(changed, addingWaiting(changed.home, { again: false }, [late]));

    expect(joined.home.floors).toStrictEqual([late, ...changed.home.floors]);
    expect(joined.home.paint).toStrictEqual(changed.home.paint);
    expect(undoStep(joined).home.floors).toStrictEqual(changed.home.floors);
  });

  it("keeps furniture where it was on the picture when its plan was read again", () => {
    const sample = createSampleHome();
    const picture = { id: crypto.randomUUID() };
    const spot = { x: 1, z: -2 };
    const piece = { id: "chair", kind: "simple", type: "armchair", at: spot, angle: 0, placedBy: "person" } as const;
    const upper = itemAt(sample.floors, 2);
    const old: HomeFloor = { ...upper, picture, arrangement: { version: 1, pieces: [piece] } };
    const { metersPerPixel } = old.plan.scale;
    const start = openHome(putContentIn(sample, putFloorIn(sample, old)));
    const again = addingWaiting(start.home, { again: true }, [{ ...upper, picture, raw: redrawn(upper.raw) }]);
    const moved = edited(start, again).home.floors[2]?.arrangement?.pieces[0]?.at;

    expect(moved?.x).toBeCloseTo((spot.x / metersPerPixel - 10) * metersPerPixel * 2);
    expect(moved?.z).toBeCloseTo((spot.z / metersPerPixel + 20) * metersPerPixel * 2);
  });
});

describe("building the whole home after reading a floor again", () => {
  it("keeps what is in the house, also once the new reading was undone", () => {
    const sample = createSampleHome();
    const choices = [itemAt(sample.floors, 2), ...sample.floors].map(({ name, storey, ...floor }) => ({
      name,
      storey,
      picture: new Blob(),
      src: "",
      floor: { ...floor, name, storey, picture: { id: crypto.randomUUID() } },
    }));
    const building: Building = {
      id: "uploaded",
      fableId: "fable",
      title: "Two versions",
      note: null,
      roof: null,
      floors: choices,
    };
    const { floor: upper } = itemAt(choices, 3);
    const reread: HomeFloor = { ...upper, width: upper.width + 1 };

    const first = edited(openHome(joinFloors(sample, building, [upper])), paint(upper));
    const again = edited(first, readAgain(upper.picture, reread));
    const moved = edited(again, rearrangeUpstairs({ kind: "remove", id: "plant-3" }));
    const changed = edited(moved, paint(upper));

    expect(changed.home.floors[0]).toMatchObject({ picture: upper.picture, arrangement: { version: 1 } });
    expect(changed.home.floors[0]?.width).toBe(reread.width);

    for (const { home } of [changed, undoStep(again)]) {
      const read = storeysToRead(building, home).flatMap(({ floor }) => [floor].filter((one) => one !== null));
      const whole = joinFloors(home, building, read);

      expect(whole.floors).toHaveLength(3);
      expect(whole.floors[2]).toBe(home.floors[0]);
      expect(whole.paint).toStrictEqual(home.paint);
    }
  });
});

const plant: ArrangedPiece = {
  id: "my plant",
  kind: "simple",
  type: "plant",
  at: { x: -1, z: -4 },
  angle: 0,
  placedBy: "person",
};
const newSofa: DesignedPiece = {
  storey: 0,
  room: 0,
  price: 600,
  reason: "It is green.",
  piece: {
    id: "new sofa",
    kind: "product",
    productId: "shop:sofa",
    optionId: "shop:sofa:1",
    title: "Green sofa",
    size: { width: 1, depth: 0.8, height: 0.8 },
    at: { x: -1, z: -2.5 },
    angle: 0,
    placedBy: "designer",
  },
};

function keepDesign(startOver: boolean): HomeEdit {
  return { name: "keep-design", input: { pieces: [newSofa], startOver } };
}

function furnitureOn({ floors }: Home): string[] {
  return floors
    .flatMap(({ arrangement }) => (arrangement ? arrangement.pieces : []))
    .filter(({ placedBy }) => placedBy !== "rules")
    .map(({ id }) => id);
}

describe("keeping a design", () => {
  it("is one step to undo, and replaces what people placed only when it starts over", () => {
    const adding = editFor(0, { kind: "add", piece: plant, at: plant.at, angle: plant.angle });
    const mine = edited(openHome(createSampleHome()), adding);
    const [planted = ""] = furnitureOn(mine.home);
    const kept = edited(mine, keepDesign(false));

    expect(furnitureOn(kept.home)).toStrictEqual([planted, "new sofa"]);
    expect(furnitureOn(edited(mine, keepDesign(true)).home)).toStrictEqual(["new sofa"]);
    expect(undoStep(kept).home).toStrictEqual(mine.home);
    expect(redoStep(undoStep(kept)).home).toStrictEqual(kept.home);
  });
});
