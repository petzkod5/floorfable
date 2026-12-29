import { describe, expect, it } from "vitest";

import { familyHome } from "../../test/sample-house.ts";
import { changeHome } from "../actions/perform.ts";
import type { UndoableCall } from "../actions/perform.ts";
import type { ArrangedPiece } from "../arrangement.ts";
import { fableSchema } from "../fable.ts";
import { itemAt } from "../item-at.ts";
import { settingsOf } from "./changes.ts";
import type { Home, HomeContent } from "./home.ts";
import { mergeContent } from "./merge-homes.ts";
import { openFable, toStoredHome } from "./stored-home.ts";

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

function reopened(home: Home): Home {
  const settings = settingsOf({ home, view: { units: "m", sun: { on: false, settings: null } } });
  const stored = JSON.stringify({ ...toStoredHome(home), settings, id: home.id, updatedAt: 0, revision: 1 });
  return openFable(fableSchema.parse(JSON.parse(stored))).home;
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

  it("keeps the floors that were laid, also after saving, and takes over the ones that were laid or taken off", () => {
    const tile = { material: "tile", color: "#232527" } as const;
    const base = changed(familyHome(), { name: "lay-floor", input: { floor: 0, rooms: ["study", "hall"], ...tile } });
    const ours = changed(base, { name: "lay-floor", input: { floor: 0, rooms: ["kitchen"], ...tile } });
    const taken = changed(base, { name: "remove-flooring", input: { floor: 0, rooms: ["study"] } });
    const theirs = changed(taken, { name: "lay-floor", input: { floor: 1, rooms: ["landing"], ...tile } });
    const [hall, kitchen] = [itemAt(base.flooring, 1), itemAt(ours.flooring, 2)];
    const landing = itemAt(theirs.flooring, 1);

    expect(reopened(ours).flooring).toStrictEqual(ours.flooring);
    expect(mergeContent(base, { base, ours, theirs }).flooring).toStrictEqual([hall, kitchen, landing]);
  });
});
