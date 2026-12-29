import { describe, expect, it } from "vitest";

import { familyHome } from "../../test/sample-house.ts";
import { changeHome } from "../actions/perform.ts";
import type { UndoableCall } from "../actions/perform.ts";
import type { ArrangedPiece } from "../arrangement.ts";
import { itemAt } from "../item-at.ts";
import type { Home, HomeContent } from "./home.ts";
import { mergeContent } from "./merge-homes.ts";

const ATTIC = {
  name: "Attic",
  kind: "other" as const,
  corners: [
    { x: -4, z: -4 },
    { x: 4, z: -4 },
    { x: 4, z: 4 },
    { x: -4, z: 4 },
  ],
};

function changed(home: Home, call: UndoableCall): Home {
  const outcome = changeHome(home, call);
  if (outcome.refusal) {
    throw new Error(outcome.refusal.message);
  }
  return outcome.home;
}

function piecesOn({ floors }: HomeContent, floor: number): ArrangedPiece[] {
  return itemAt(floors, floor).arrangement?.pieces ?? [];
}

describe("merging homes", () => {
  it("takes back rooms and floors that the assistant drew, and keeps the furniture a person moved out since", () => {
    const ours = familyHome();
    const withAttic = changed(ours, { name: "draw-floor", input: { floor: 2, name: "Attic", rooms: [ATTIC] } });
    const base = changed(withAttic, { name: "remove-rooms", input: { floor: 0, rooms: ["study"] } });
    const theirs = changed(base, { name: "remove-furniture", input: { floor: 1, id: "plant-6" } });
    const merged = mergeContent(ours, { base, ours, theirs });
    const upstairs = piecesOn(merged, 2);

    expect(base.floors).toHaveLength(4);
    expect(merged.floors.map(({ raw }) => raw)).toStrictEqual(ours.floors.map(({ raw }) => raw));
    expect(upstairs.length).toBeGreaterThan(0);
    expect(upstairs.map(({ id }) => id)).not.toContain("plant-6");
  });
});
