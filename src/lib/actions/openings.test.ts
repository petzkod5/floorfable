import { describe, expect, it } from "vitest";

import { familyHome } from "../../test/sample-house.ts";
import { describeFurniture } from "../home/describe-furniture.ts";
import { makeHome } from "../home/home.ts";
import type { OpenHome } from "../home/home.ts";
import { compassFor } from "../home/where-in-room.ts";
import { itemAt } from "../item-at.ts";
import { buildPlan } from "../plan/build.ts";
import { planArrival } from "../plan/entrance.ts";
import type { Spot } from "../plan/geometry.ts";
import { savedPlanSchema } from "../plan/saved-plan.ts";
import { surroundingsOf } from "../plan/surroundings.ts";
import { performAction } from "./perform.ts";

const SAMPLE: OpenHome = { home: familyHome(), view: { units: "m", sun: { on: false, settings: null } } };
const KITCHEN_DOOR = { x: 1.22, z: -4.27 };
const HALL_TO_KITCHEN = { x: -3.75, z: -1.22 };
const LIVING_TO_HALL = { x: -4.27, z: 1.5 };

function perform(opened: OpenHome, name: string, input: object): OpenHome {
  const outcome = performAction(opened, name, { floor: 0, ...input });
  if (outcome.kind !== "changed") {
    throw new Error(`${name} changed nothing: ${JSON.stringify(outcome)}`);
  }
  return outcome.opened;
}

function reasonFor(name: string, input: object): string | null {
  const outcome = performAction(SAMPLE, name, { floor: 0, ...input });
  return outcome.kind === "refused" ? outcome.refusal.message : null;
}

function startOfWalk({ home }: OpenHome): string | undefined {
  return planArrival(surroundingsOf(home.house.ground.placed, [])).door?.into?.name;
}

function saveAndOpen({ home, view }: OpenHome): OpenHome {
  const floors = home.floors.map((floor) => {
    const raw = savedPlanSchema.parse(floor.raw);
    return { ...floor, raw, plan: buildPlan(raw) };
  });
  return { home: makeHome({ ...home, floors }), view };
}

function misplacedIn({ home }: OpenHome): [all: string[], misplaced: string[]] {
  const furniture = describeFurniture(home, home.house.ground, compassFor(0), "m");
  return [furniture.map(({ id }) => id), furniture.filter(({ isInBadPlace }) => isInBadPlace).map(({ id }) => id)];
}

describe("doors and windows of the sample house", () => {
  it("begins a walk at the chosen front door until that door is gone or no longer leads outside", () => {
    const chosen = perform(SAMPLE, "choose-front-door", { at: KITCHEN_DOOR });
    const moved = saveAndOpen(perform(chosen, "move-wall", { at: { x: -0.91, z: -4.27 }, by: { x: 0, z: -1 } }));
    const at = { ...KITCHEN_DOOR, z: KITCHEN_DOOR.z - 1 };
    const changes: [string, object][] = [
      ["remove-openings", { at: [at] }],
      ["change-opening", { at, kind: "window" }],
      ["change-opening", { at, to: { x: 1.07, z: 0.61 }, width: 0.9 }],
    ];

    expect([SAMPLE, chosen, moved].map((home) => startOfWalk(home))).toStrictEqual(["Hall", "Kitchen", "Kitchen"]);
    expect(changes.map(([name, input]) => startOfWalk(perform(moved, name, input)))).toStrictEqual([
      "Hall",
      "Hall",
      "Hall",
    ]);
  });

  it("refuses a door or window that can't be built, and a front door that leads nowhere, and says why", () => {
    const wider = (width: number, end: Spot): string | null =>
      reasonFor("change-opening", { at: HALL_TO_KITCHEN, width, end });

    expect([
      wider(1.5, { x: -3.35, z: -1.22 }),
      wider(0.2, { x: -3.35, z: -1.22 }),
      wider(1.2, { x: -4.15, z: -1.22 }),
      reasonFor("change-opening", { at: { x: 1.37, z: -1.22 }, width: 3, end: { x: 1.77, z: -1.22 } }),
      reasonFor("choose-front-door", { at: HALL_TO_KITCHEN }),
    ]).toStrictEqual([
      expect.stringMatching(/overlap the passage/u),
      expect.stringMatching(/narrower than 0.3 m/u),
      expect.stringMatching(/another wall meets/u),
      expect.stringMatching(/past the end/u),
      expect.stringMatching(/lead from a room to the outside/u),
    ]);
  });

  it("marks furniture that stands in front of a new door, and leaves it there", () => {
    const [first] = misplacedIn(SAMPLE);
    const arranged = perform(SAMPLE, "remove-furniture", { id: itemAt(first, 0) });
    const withDoor = perform(arranged, "add-openings", { openings: [{ kind: "door", at: LIVING_TO_HALL }] });

    expect(misplacedIn(arranged)).toStrictEqual([first.slice(1), []]);
    expect(misplacedIn(withDoor)).toStrictEqual([first.slice(1), [expect.stringMatching(/television/u)]]);
  });
});
