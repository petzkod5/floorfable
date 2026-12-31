import { describe, expect, it } from "vitest";

import { singleRoom, spotIn } from "../../../test/turned-homes.ts";
import { floorToArrange } from "../../house/floor-to-arrange.ts";
import { buildHouse } from "../../house/house.ts";
import { EYE_HEIGHT } from "../walk.ts";
import { FIRST_CABINET, refit, sizeFor } from "./cabinets.ts";
import { newCabinetPiece, newPiece } from "./new-piece.ts";
import { pieceAhead, sightsOn } from "./piece-ahead.ts";

const WIDTH = 8;
const inRoom = spotIn([WIDTH, 6], 0);

describe("the piece in the middle of the view on a walk", () => {
  const pieces = [
    { ...newPiece("sofa"), id: "far", at: inRoom(3, 3) },
    { ...newPiece("armchair"), id: "near", at: inRoom(5, 3) },
    { ...newPiece("sofa"), id: "outside", at: inRoom(WIDTH + 1.2, 3) },
    { ...newCabinetPiece(FIRST_CABINET), id: "base", at: inRoom(0.4, 3) },
    {
      ...newCabinetPiece(refit(FIRST_CABINET, "wall", sizeFor("wall", FIRST_CABINET.size))),
      id: "wall",
      at: inRoom(0.4, 3),
    },
  ].map((piece) => ({ ...piece, angle: 0 }));
  const plan = singleRoom("living", [WIDTH, 6], 0);
  const home = buildHouse([{ name: "Main floor", storey: 0, plan, arrangement: { version: 1, pieces } }]);
  const sights = sightsOn(floorToArrange(home, home.ground), home.ground.placed);

  function seen(fromX: number, toward: "west" | "east", pitch: number, walls = sights.walls): string | null {
    const heading = toward === "west" ? Math.PI / 2 : -Math.PI / 2;
    return (
      pieceAhead({ person: inRoom(fromX, 3), eye: EYE_HEIGHT, heading, pitch }, { ...sights, walls })?.piece.id ?? null
    );
  }

  it("is the nearest one in the line of sight, over what is lower, within 3 m and not behind a wall", () => {
    expect({
      nearest: seen(6.4, "west", -0.8),
      over: seen(5.8, "west", -0.5),
      tooFar: seen(7.5, "west", -0.24),
      above: seen(6.4, "west", 0),
      behindWall: seen(WIDTH - 0.6, "east", -0.6),
      withoutWall: seen(WIDTH - 0.6, "east", -0.6, []),
      onTheWall: seen(1.8, "west", 0),
      belowIt: seen(1.8, "west", -0.6),
    }).toStrictEqual({
      nearest: "near",
      over: "far",
      tooFar: null,
      above: null,
      behindWall: null,
      withoutWall: "outside",
      onTheWall: "wall",
      belowIt: "base",
    });
  });
});
