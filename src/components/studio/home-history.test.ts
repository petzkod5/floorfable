import { describe, expect, it } from "vitest";

import { surfaceId } from "../../lib/home/paint-surfaces.ts";
import { asReadFloor, putFloorIn } from "../../lib/home/read-floors.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { Picture } from "../../lib/picture.ts";
import type { FurnitureEdit } from "../../lib/plan/furniture/arrange.ts";
import { ceilingOf } from "../../lib/plan/paint/ceilings.ts";
import { editHome, openHome, redoStep, undoStep } from "./home-history.ts";
import type { HomeEdit, HomeHistory } from "./home-history.ts";
import { createSampleHome, joinFloors, putContentIn, storeysToRead } from "./home.ts";
import type { Building, HomeFloor } from "./home.ts";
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

describe("undoing changes to the furniture", () => {
  it("goes back and forth, puts it all back in one step, and leaves the other floors as they are", () => {
    const start = openHome(createSampleHome());
    const { floors, house } = start.home;
    const changed = edited(start, rearrangeUpstairs({ kind: "remove", id: "plant-6" }));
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
    const building: Building = { id: "uploaded", title: "Two versions", note: null, roof: null, floors: choices };
    const { floor: upper } = itemAt(choices, 3);
    const reread: HomeFloor = { ...upper, width: upper.width + 1 };

    const first = edited(openHome(joinFloors(sample, building, [upper])), paint(upper));
    const again = edited(first, readAgain(upper.picture, reread));
    const moved = edited(again, rearrangeUpstairs({ kind: "remove", id: "plant-6" }));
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
