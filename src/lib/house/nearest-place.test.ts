import { describe, expect, it } from "vitest";

import { inFeet, levelsOf, sampleHouse } from "../../test/sample-house.ts";
import { refusalAt } from "../plan/furniture/arrange.ts";
import type { Place } from "../plan/furniture/arrange.ts";
import { newPiece } from "../plan/furniture/new-piece.ts";
import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { floorToArrange } from "./floor-to-arrange.ts";
import { nearestPlace } from "./nearest-place.ts";
import { roomAt } from "./room-at.ts";

const house = sampleHouse();
const { main } = levelsOf(house);
const floor = floorToArrange(house, main);
const table = newPiece("table-for-six");
const besideWall = inFeet(13.2, 25);
const inPowderRoom = inFeet(25, 13);

function placeNear(at: Spot): Place {
  const person = { ...at, heading: 0, room: roomAt(main, at, null) };
  const place = nearestPlace({ level: main, floor, piece: table, person, angle: null });
  if (!place) {
    throw new Error("There is no free place");
  }
  return place;
}

describe("the nearest free place for a new piece", () => {
  it("is free, close to the person and in the same room", () => {
    const place = placeNear(besideWall);

    expect(refusalAt(floor, table, place)).toBeNull();
    expect(roomAt(main, place.at, null)).toBe(roomAt(main, besideWall, null));
    expect(distance(place.at, besideWall)).toBeLessThan(2.5);
  });

  it("isn't looked for in other rooms if this one is too small", () => {
    expect(() => placeNear(inPowderRoom)).toThrow("There is no free place");
  });
});
