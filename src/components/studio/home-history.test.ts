import { describe, expect, it } from "vitest";

import type { ArrangedPiece } from "../../lib/arrangement.ts";
import type { DesignedPiece } from "../../lib/design/design.ts";
import { NO_ANSWERS } from "../../lib/design/taste.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { Picture } from "../../lib/picture.ts";
import type { FurnitureEdit } from "../../lib/plan/furniture/arrange.ts";
import { addCoat } from "../../lib/plan/paint/coats.ts";
import { addingWaiting } from "./add-waiting.ts";
import { editHome, openHome, redoStep, undoStep } from "./home-history.ts";
import type { HomeEdit } from "./home-history.ts";
import { createSampleHome, joinFloors, makeHome, storeysToRead, withDesign, withFloor, withFurniture } from "./home.ts";
import type { Building, Home, HomeFloor } from "./home.ts";
import { putReadingIn } from "./late-answers.ts";

const at = { x: 1, z: 2, part: "wall" } as const;

function paint(storey: number): HomeEdit {
  const apply = (now: Home): Home => ({ ...now, paint: addCoat(now.paint, { ...at, storey, color: "#aa0000" }) });
  return { words: "painted", storey, apply };
}

function readAgain(picture: Picture, floor: HomeFloor): HomeEdit {
  return { words: "read the plan again", storey: floor.storey, apply: (now) => putReadingIn(now, picture, floor) };
}

function rearrangeUpstairs(edit: FurnitureEdit): HomeEdit {
  return { words: "changed the furniture", storey: 1, apply: (now) => withFurniture(now, 1, edit) };
}

describe("undoing changes to the furniture", () => {
  it("goes back and forth, puts it all back in one step, and leaves the other floors as they are", () => {
    const start = openHome(createSampleHome());
    const { floors, house } = start.home;
    const changed = editHome(start, rearrangeUpstairs({ kind: "remove", id: "plant-6" }));
    const back = editHome(changed, rearrangeUpstairs({ kind: "put-back" }));

    expect(changed.home.floors.filter((floor, index) => floor !== floors[index])).toHaveLength(1);
    expect(changed.home.house.levels.filter((level, index) => level !== house.levels[index])).toHaveLength(1);
    expect(undoStep(changed).home).toStrictEqual(start.home);
    expect(redoStep(undoStep(changed)).home).toStrictEqual(changed.home);
    expect(back.home).toStrictEqual(start.home);
    expect(undoStep(back).home).toStrictEqual(changed.home);
    expect(editHome(back, rearrangeUpstairs({ kind: "put-back" })).past).toHaveLength(2);
  });
});

describe("undoing a new reading", () => {
  it("puts back all that a new reading replaced, also when it finishes after an undo", () => {
    const home = createSampleHome();
    const main = itemAt(home.floors, 1);
    const arranged: HomeFloor = { ...main, arrangement: { version: 1, pieces: [] } };
    const reread: HomeFloor = { ...main, picture: { id: crypto.randomUUID() }, plan: { ...main.plan } };
    const mine = editHome(openHome(withFloor(home, arranged)), paint(main.storey));

    const read = editHome(undoStep(editHome(mine, paint(2))), readAgain(main.picture, reread));
    const undone = undoStep(read);

    expect(read.home.paint).toStrictEqual([]);
    expect(read.home.floors[1]).toStrictEqual({ ...arranged, picture: reread.picture, plan: reread.plan });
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
    const changed = editHome(editHome(start, rearrangeUpstairs({ kind: "remove", id: "plant-6" })), paint(1));
    const joined = editHome(changed, addingWaiting({ again: false }, [late]));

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
    const { center, scale } = old.plan;
    const { metersPerPixel } = scale;
    const plan = {
      ...old.plan,
      center: { x: center.x + 10, y: center.y - 20 },
      scale: { ...scale, metersPerPixel: metersPerPixel * 2 },
    };
    const again = addingWaiting({ again: true }, [{ ...upper, picture, plan }]);
    const { home } = editHome(openHome(withFloor(sample, old)), again);
    const moved = home.floors[2]?.arrangement?.pieces[0]?.at;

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
    const reread: HomeFloor = { ...upper, plan: { ...upper.plan } };

    const first = editHome(openHome(joinFloors(sample, building, [upper])), paint(upper.storey));
    const again = editHome(first, readAgain(upper.picture, reread));
    const moved = editHome(again, rearrangeUpstairs({ kind: "remove", id: "plant-6" }));
    const changed = editHome(moved, paint(upper.storey));

    expect(changed.home.floors[0]).toMatchObject({ picture: upper.picture, arrangement: { version: 1 } });
    expect(changed.home.floors[0]?.plan).toBe(reread.plan);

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
  at: { x: -5, z: 1 },
  angle: 0,
  placedBy: "person",
};
const newSofa: DesignedPiece = {
  storey: 0,
  room: 2,
  price: 600,
  reason: "It is green.",
  piece: {
    id: "new sofa",
    kind: "product",
    productId: "shop:sofa",
    optionId: "shop:sofa:1",
    title: "Green sofa",
    size: { width: 1, depth: 0.8, height: 0.8 },
    at: { x: -7, z: 2 },
    angle: 0,
    placedBy: "designer",
  },
};

function keepDesign(startOver: boolean): HomeEdit {
  const asked = { room: null, startOver, taste: NO_ANSWERS };
  const design = { ...asked, summary: "", pieces: [newSofa], missing: [], total: 600, currency: "USD" };
  return { words: "kept the design", storey: null, apply: (now) => withDesign(now, design).home };
}

function furnitureOn({ floors }: Home): string[] {
  return floors
    .flatMap(({ arrangement }) => (arrangement ? arrangement.pieces : []))
    .filter(({ placedBy }) => placedBy !== "rules")
    .map(({ id }) => id);
}

describe("keeping a design", () => {
  it("is one step to undo, and replaces what people placed only when it starts over", () => {
    const adding: FurnitureEdit = { kind: "add", piece: plant, at: plant.at, angle: plant.angle };
    const mine = editHome(openHome(createSampleHome()), {
      words: "added a plant",
      storey: 0,
      apply: (now) => withFurniture(now, 0, adding),
    });
    const kept = editHome(mine, keepDesign(false));

    expect(furnitureOn(kept.home)).toStrictEqual([plant.id, "new sofa"]);
    expect(furnitureOn(editHome(mine, keepDesign(true)).home)).toStrictEqual(["new sofa"]);
    expect(undoStep(kept).home).toStrictEqual(mine.home);
    expect(redoStep(undoStep(kept)).home).toStrictEqual(kept.home);
  });
});
