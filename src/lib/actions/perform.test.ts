import { describe, expect, it } from "vitest";

import { familyHome } from "../../test/sample-house.ts";
import type { WholeRoomDescription } from "../home/describe-home.ts";
import { makeHome } from "../home/home.ts";
import type { OpenHome } from "../home/home.ts";
import { itemAt } from "../item-at.ts";
import type { FreePlaces } from "./looks.ts";
import { performAction } from "./perform.ts";
import type { Outcome } from "./perform.ts";

const VIEW: OpenHome["view"] = { units: "ft", sun: { on: false, settings: null } };
const LIVING_ROOM = { floor: 0, room: "living-room" };
const ARMCHAIR = { kind: "simple", type: "armchair" };

function answerTo(opened: OpenHome, name: string, input: unknown): Extract<Outcome, { kind: "answered" }>["answer"] {
  const outcome = performAction(opened, name, input);
  if (outcome.kind !== "answered") {
    throw new Error(`${name} gave no answer: ${JSON.stringify(outcome)}`);
  }
  return outcome.answer;
}

function changedBy(opened: OpenHome, name: string, input: unknown): OpenHome {
  const outcome = performAction(opened, name, input);
  if (outcome.kind !== "changed") {
    throw new Error(`${name} changed nothing: ${JSON.stringify(outcome)}`);
  }
  return outcome.opened;
}

function describeLivingRoom(opened: OpenHome): WholeRoomDescription {
  const answer = answerTo(opened, "describe-home", LIVING_ROOM);
  if (!("scope" in answer) || answer.scope !== "room") {
    throw new Error("That isn't a room.");
  }
  return answer;
}

function findPlaces(opened: OpenHome): FreePlaces["places"] {
  const answer = answerTo(opened, "find-free-places", { ...LIVING_ROOM, piece: ARMCHAIR });
  return "places" in answer ? answer.places : [];
}

describe("the list of actions", () => {
  it("furnishes and paints the sample house with what its own answers say", () => {
    const start: OpenHome = { home: familyHome(), view: VIEW };
    const places = findPlaces(start);
    const surfaces = describeLivingRoom(start).surfaces.map(({ id }) => id);

    const refused = places.filter(({ at, angle }) => {
      const input = { floor: 0, item: ARMCHAIR, at, angle };
      return performAction(start, "add-furniture", input).kind !== "changed";
    });
    const { at, angle } = itemAt(places, 0);
    const furnished = changedBy(start, "add-furniture", { floor: 0, id: "mine", item: ARMCHAIR, at, angle });
    const painted = changedBy(furnished, "paint", { floor: 0, surfaces, color: "#9FB08C" });

    expect(refused).toStrictEqual([]);

    const after = describeLivingRoom(painted);

    expect(after.furniture.find(({ id }) => id === "mine")).toMatchObject({ at, angle, isInBadPlace: false });
    expect(after.surfaces).toMatchObject(surfaces.map((id) => ({ id, color: "#9fb08c" })));
  });

  it("says why it refuses and what is in the way", () => {
    const opened: OpenHome = { home: familyHome(), view: VIEW };
    const onSofa = { floor: 0, item: ARMCHAIR, at: { x: -7.98, z: 1.89 } };

    expect(performAction(opened, "add-furniture", onSofa)).toStrictEqual({
      kind: "refused",
      refusal: { message: "That overlaps the sofa", inTheWay: { id: "sofa-10", name: "sofa" } },
    });
    expect(JSON.stringify(performAction(opened, "add-furniture", { ...onSofa, at: { x: "left", z: 0 } }))).toContain(
      "That input is wrong. at.x:",
    );
  });
});

describe("describing a home with eight full floors", () => {
  it("gives a part at a time and says what it left out", () => {
    const { floors, ...sample } = familyHome();
    const main = itemAt(floors, 1);
    const pieces = Array.from({ length: 500 }, (_, index) => ({
      id: `plant ${index}`,
      kind: "simple" as const,
      type: "plant" as const,
      at: { x: -6, z: 1 },
      angle: 0,
      placedBy: "person" as const,
    }));
    const full = Array.from({ length: 8 }, (_, storey) => ({
      ...main,
      storey,
      arrangement: { version: 1 as const, pieces },
    }));
    const opened: OpenHome = { home: makeHome({ ...sample, floors: full }), view: VIEW };
    const longest = 40_000;

    const whole = answerTo(opened, "describe-home", {});
    const floor = answerTo(opened, "describe-home", { floor: 7 });
    const rest = answerTo(opened, "describe-home", { ...LIVING_ROOM, skip: 400 });

    expect(whole).toMatchObject({ floors: full.map(({ storey }) => ({ floor: storey, furniture: 500 })) });
    expect([whole, floor, rest].filter((answer) => JSON.stringify(answer).length > longest)).toStrictEqual([]);
    expect(floor).toHaveProperty("leftOut.0", "400 more pieces of furniture.");
    expect(rest).toMatchObject({ leftOut: ["The first 400 pieces of furniture, as asked."] });
  });
});
