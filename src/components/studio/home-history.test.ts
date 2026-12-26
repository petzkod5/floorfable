import { describe, expect, it } from "vitest";

import { itemAt } from "../../lib/item-at.ts";
import type { FurnitureEdit } from "../../lib/plan/furniture/arrange.ts";
import { addCoat } from "../../lib/plan/paint/coats.ts";
import { editHome, openHome, picturesIn, redoStep, undoStep } from "./home-history.ts";
import type { HomeEdit } from "./home-history.ts";
import { createSampleHome, joinFloors, storeysToRead, withFloor, withFurniture } from "./home.ts";
import type { Building, Home, HomeFloor } from "./home.ts";
import { putReadingIn } from "./late-answers.ts";

const at = { x: 1, z: 2, part: "wall" } as const;

function paint(storey: number): HomeEdit {
  const apply = (now: Home): Home => ({ ...now, paint: addCoat(now.paint, { ...at, storey, color: "#aa0000" }) });
  return { words: "painted", storey, apply };
}

function readAgain(picture: Blob, floor: HomeFloor): HomeEdit {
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
    const picture = new Blob();
    const arranged: HomeFloor = {
      ...main,
      src: "blob:first",
      arrangement: { version: 1, pieces: [] },
      uploadedPicture: picture,
    };
    const reread: HomeFloor = { ...main, src: "blob:second", plan: { ...main.plan } };
    const mine = editHome(openHome(withFloor(home, arranged)), paint(main.storey));

    const read = editHome(undoStep(editHome(mine, paint(2))), readAgain(picture, reread));
    const undone = undoStep(read);

    expect(read.home.paint).toStrictEqual([]);
    expect(read.home.floors[1]?.arrangement).toBe(arranged.arrangement);
    expect(undone.home).toStrictEqual(mine.home);
    expect(redoStep(undone).home).toStrictEqual(read.home);
    expect(picturesIn(read)).toContain("blob:first");
    expect(picturesIn(undone)).toContain("blob:second");
  });
});

describe("building the whole home after reading a floor again", () => {
  it("keeps what is in the house, also once the new reading was undone", () => {
    const sample = createSampleHome();
    const olderUpper = { ...itemAt(sample.floors, 2), src: "blob:older" };
    const choices = [olderUpper, ...sample.floors].map((floor) => {
      const picture = new Blob();
      return { ...floor, picture, floor: { ...floor, uploadedPicture: picture } };
    });
    const building: Building = { id: "uploaded", title: "Two versions", note: null, roof: null, floors: choices };
    const { floor: upper, picture } = itemAt(choices, 3);
    const reread: HomeFloor = { ...upper, src: "blob:second", plan: { ...upper.plan } };

    const first = editHome(openHome(joinFloors(sample, building, [upper])), paint(upper.storey));
    const again = editHome(first, readAgain(picture, reread));
    const moved = editHome(again, rearrangeUpstairs({ kind: "remove", id: "plant-6" }));
    const changed = editHome(moved, paint(upper.storey));

    expect(changed.home.floors[0]).toMatchObject({ src: "blob:second", arrangement: { version: 1 } });

    for (const { home } of [changed, undoStep(again)]) {
      const read = storeysToRead(building, home).flatMap(({ floor }) => [floor].filter((one) => one !== null));
      const whole = joinFloors(home, building, read);

      expect(whole.floors).toHaveLength(3);
      expect(whole.floors[2]).toBe(home.floors[0]);
      expect(whole.paint).toStrictEqual(home.paint);
    }
  });
});
