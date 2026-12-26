import { describe, expect, it, vi } from "vitest";

import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { arrange, pieceOn } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, FurnitureEdit } from "../../../lib/plan/furniture/arrange.ts";
import { createSampleHome } from "../../studio/home.ts";
import { createNudge } from "./nudge.ts";
import type { Nudging } from "./nudge.ts";
import { takeHold } from "./take-hold.ts";
import type { Hold } from "./take-hold.ts";

const { house } = createSampleHome();
const level = itemAt(house.levels, 1);
const armchair = floorToArrange(house, level).onShow.pieces.find(({ id }) => id.startsWith("armchair"));

function arrangeLast(floors: FloorToArrange[], edit: FurnitureEdit): boolean {
  const floor = itemAt(floors, floors.length - 1);
  const arranged = arrange(floor, edit);
  if (arranged.refusal || !arranged.arrangement) {
    return false;
  }
  floors.push({ ...floor, onShow: arranged.arrangement });
  return true;
}

function nudgingLast(floors: FloorToArrange[]): Nudging {
  const floor = itemAt(floors, floors.length - 1);
  const hold: { current: Hold | null } = { current: null };
  const control: Nudging["control"] = {
    hold,
    isDragging: () => false,
    take: (piece, grip) => {
      const mark = vi.fn<() => void>();
      const marks = { onHold: mark, onStand: mark, onRest: mark };
      hold.current = takeHold({ piece, floor, grip, ...marks, onArrange: (edit) => arrangeLast(floors, edit) });
      return hold.current;
    },
    drop: () => {
      hold.current?.drop();
      hold.current = null;
    },
    putBack: () => hold.current?.putBack(),
  };
  return { control, piece: pieceOn(floor, armchair?.id), level, units: "m", arranging: null };
}

describe("moving a piece with the arrow keys", () => {
  it("goes on after an undo, but not before the last move is on the screen", () => {
    const nudge = createNudge();
    const floors = [floorToArrange(house, level)];

    function moveUp(): void {
      const onScreen = nudgingLast(floors);
      for (const z of [-0.1, 0.1]) {
        nudge.step(onScreen, { x: 0, z }, false);
        nudge.settle(onScreen);
      }
      nudge.forgetOutdated();
    }

    moveUp();
    moveUp();
    const undone = floors.pop();
    moveUp();

    expect(floors).toHaveLength(3);
    expect(floors[2]).toStrictEqual(undone);
  });
});
