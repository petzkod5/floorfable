import { describe, expect, it } from "vitest";

import { doorsOn, doorwaysOf, faultsOfDoors, faultsOfFrame } from "../../test/door-faults.ts";
import { homesWithAwkwardDoors } from "../../test/door-homes.ts";

const homes = homesWithAwkwardDoors();
const levels = homes.flatMap((house) => house.levels.map((level) => ({ house, level })));

describe("doors and their frames", () => {
  it("stay in their own room, clear of walls, stairs, furniture and other openings", () => {
    const faults = levels.flatMap(({ house, level }, index) => [
      ...doorwaysOf(level).flatMap((doorway) =>
        faultsOfFrame(doorway, level).map((fault) => `${index} at ${doorway.opening.from.toFixed(2)} ${fault}`),
      ),
      ...faultsOfDoors(house, level).map((fault) => `${index} ${fault}`),
    ]);

    expect(faults).toStrictEqual([]);
  });

  it("opens the front door of most homes and rolls up the garage's", () => {
    const kinds = levels.flatMap(({ house, level }) => doorsOn(house, level).map(({ kind }) => kind));

    expect(kinds.filter((kind) => kind === "garage")).toHaveLength(1);
    expect(kinds.filter((kind) => kind === "front").length).toBeGreaterThan(homes.length / 2);
  });
});
