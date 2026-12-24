import { describe, expect, it } from "vitest";

import { itemAt } from "../../lib/item-at.ts";
import { addCoat } from "../../lib/plan/paint/coats.ts";
import { editHome, openHome, picturesIn, redoStep, undoStep } from "./home-history.ts";
import type { HomeEdit } from "./home-history.ts";
import { createSampleHome, withFloor } from "./home.ts";
import type { Home, HomeFloor } from "./home.ts";

const at = { x: 1, z: 2, part: "wall" } as const;

function paint(storey: number): HomeEdit {
  const apply = (now: Home): Home => ({ ...now, paint: addCoat(now.paint, { ...at, storey, color: "#aa0000" }) });
  return { words: "painted", storey, apply };
}

function readAgain(floor: HomeFloor): HomeEdit {
  return { words: "read the plan again", storey: floor.storey, apply: (now) => withFloor(now, floor) };
}

describe("undoing a new reading", () => {
  it("puts back all that a new reading replaced, also when it finishes after an undo", () => {
    const home = createSampleHome();
    const main = itemAt(home.floors, 1);
    const arranged: HomeFloor = { ...main, src: "blob:first", arrangement: { version: 1, pieces: [] } };
    const reread: HomeFloor = { ...main, src: "blob:second" };
    const mine = editHome(openHome(withFloor(home, arranged)), paint(main.storey));

    const read = editHome(undoStep(editHome(mine, paint(2))), readAgain(reread));
    const undone = undoStep(read);

    expect(read.home.paint).toStrictEqual([]);
    expect(undone.home).toStrictEqual(mine.home);
    expect(redoStep(undone).home).toStrictEqual(read.home);
    expect(picturesIn(read)).toContain("blob:first");
    expect(picturesIn(undone)).toContain("blob:second");
  });
});
