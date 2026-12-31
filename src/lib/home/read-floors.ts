import { z } from "zod";

import type { Arrangement } from "../arrangement.ts";
import { drawnFloorSchema, takenFloorSchema } from "../fable.ts";
import { storeySchema } from "../floors.ts";
import { carryOnPicture } from "../house/carry-place.ts";
import type { Picture } from "../picture.ts";
import { buildPlan } from "../plan/build.ts";
import { isDrawnIn, withContent } from "./home.ts";
import type { Home, HomeContent, HomeFloor } from "./home.ts";

export const readFloorSchema = drawnFloorSchema.extend({
  name: z.string(),
  storey: storeySchema,
  task: takenFloorSchema.optional(),
});
export type ReadFloor = z.infer<typeof readFloorSchema>;

export function asReadFloor({ raw, ...floor }: HomeFloor): ReadFloor {
  return { ...floor, plan: raw };
}

export function fromReadFloor({ plan: raw, ...floor }: ReadFloor): HomeFloor {
  return { ...floor, raw, plan: buildPlan(raw) };
}

export function addFloors(content: HomeContent, added: HomeFloor[]): HomeContent {
  let now = content;
  for (const floor of added) {
    if (!now.floors.some((one) => isDrawnIn(one, floor.picture))) {
      now = putFloorIn(now, floor);
    }
  }
  return now;
}

export function putFloorIn(content: HomeContent, floor: HomeFloor): HomeContent {
  const others = withoutStorey(content, floor.storey);
  return { ...others, floors: [...others.floors, floor] };
}

export function putReadingIn(home: Home, picture: Picture, reading: HomeFloor): Home {
  const floor = home.floors.find((one) => isDrawnIn(one, picture));
  if (!floor) {
    return home;
  }
  const { name, storey } = floor;
  const arrangement = carryFurniture(floor, reading);
  return withContent(home, putFloorIn(home, { ...reading, name, storey, arrangement }));
}

function carryFurniture(floor: HomeFloor, reading: HomeFloor): Arrangement | null {
  const { arrangement } = floor;
  return (
    arrangement && {
      ...arrangement,
      pieces: arrangement.pieces.map((piece) => ({ ...piece, at: carryOnPicture(piece.at, floor, reading) })),
    }
  );
}

export function withoutStorey(content: HomeContent, storey: number): HomeContent {
  const { floors, paint, flooring } = content;
  return {
    ...content,
    floors: floors.filter((floor) => floor.storey !== storey),
    paint: paint.filter((coat) => (coat.storey ?? 0) !== storey),
    flooring: flooring.some((laid) => laid.storey === storey)
      ? flooring.filter((laid) => laid.storey !== storey)
      : flooring,
  };
}
