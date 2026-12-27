import { describe, expect, it } from "vitest";

import { inFeet, levelsOf, sampleHouse } from "../../../test/sample-house.ts";
import { singleRoom, spotIn } from "../../../test/turned-homes.ts";
import { floorToArrange } from "../../house/floor-to-arrange.ts";
import { buildHouse } from "../../house/house.ts";
import { distance } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import { EYE_HEIGHT } from "../walk.ts";
import { refusalAt } from "./arrange.ts";
import type { FloorToArrange } from "./arrange.ts";
import { FURNITURE } from "./catalog.ts";
import { newPiece } from "./new-piece.ts";
import { placeAhead } from "./place-ahead.ts";

const SOFA = newPiece("sofa");
const SLANT = 30;
const TURNED = (SLANT * Math.PI) / 180;
const inRoom = spotIn([8, 6], SLANT);

function slantedRoom(): FloorToArrange {
  const plan = singleRoom("living", [8, 6], SLANT);
  const home = buildHouse([{ name: "Main floor", storey: 0, plan, arrangement: { version: 1, pieces: [] } }]);
  return floorToArrange(home, home.ground);
}

function lookingAt(person: Spot, target: Spot): { person: Spot; eye: number; heading: number; pitch: number } {
  return {
    person,
    eye: EYE_HEIGHT,
    heading: Math.atan2(person.x - target.x, person.z - target.z),
    pitch: -Math.atan2(EYE_HEIGHT, distance(person, target)),
  };
}

describe("placing furniture where you look", () => {
  const floor = slantedRoom();
  const { walls } = floor.footing;
  const middle = inRoom(4, 3);

  it("puts a piece on the floor where you look, and at most 6 m away", () => {
    const target = inRoom(5.5, 2);
    const open = placeAhead(lookingAt(middle, target), walls, { ...FURNITURE.sofa, angle: 1 });
    const beyond = placeAhead({ ...lookingAt(middle, target), pitch: 0.2 }, [], { ...FURNITURE.sofa, angle: 1 });

    expect(distance(open.at, target)).toBeLessThan(1e-9);
    expect(open.angle).toBe(1);
    expect(distance(beyond.at, middle)).toBeCloseTo(6);
  });

  it("rests a piece against the wall you look at, at any angle, where the floor just before it is refused", () => {
    const gaze = { ...lookingAt(middle, inRoom(4.4, 0)), pitch: 0 };
    const angles = [0, 0.3, Math.PI / 2, 2].map((angle) => angle - TURNED);
    const against = angles.map((angle) => placeAhead(gaze, walls, { ...FURNITURE.sofa, angle }));
    const tooClose = angles.map((angle) =>
      placeAhead(lookingAt(middle, inRoom(4.4, 0.11)), walls, { ...FURNITURE.sofa, angle }),
    );

    expect(against.map((place) => refusalAt(floor, SOFA, place))).toStrictEqual([null, null, null, null]);
    expect(tooClose.map((place) => refusalAt(floor, SOFA, place)?.because)).toStrictEqual(angles.map(() => "wall"));
  });

  it("looks through a doorway into the next room", () => {
    const { main } = levelsOf(sampleHouse());
    const { footing } = floorToArrange(sampleHouse(), main);
    const person = inFeet(8, 17);
    const target = inFeet(8, 11);
    const { at } = placeAhead(lookingAt(person, target), footing.walls, { ...FURNITURE.plant, angle: 0 });

    expect(distance(at, target)).toBeLessThan(1e-9);
  });
});
