import { z } from "zod";

import { FLOOR_LIMIT, MAX_FLOORS } from "../fable.ts";
import { isDrawnIn, withContent } from "../home/home.ts";
import { addFloors, fromReadFloor, putReadingIn, readFloorSchema } from "../home/read-floors.ts";
import { pictureSchema } from "../picture.ts";
import { defineHomeChange, refuse } from "./action.ts";

export const READING_ACTIONS = {
  "add-read-floors": defineHomeChange(
    {
      description: "Puts floors that were read from a plan into the home. One at the same height is replaced.",
      input: z.strictObject({ floors: z.array(readFloorSchema).min(1).max(MAX_FLOORS) }),
    },
    (home, { floors }) => {
      const added = floors.filter(({ picture }) => !home.floors.some((floor) => isDrawnIn(floor, picture)));
      const content = addFloors(
        home,
        added.map((floor) => fromReadFloor(floor)),
      );
      const names = floors.map(({ name }) => name).join(" and ");
      return content.floors.length > MAX_FLOORS
        ? refuse(FLOOR_LIMIT)
        : {
            refusal: null,
            home: added.length === 0 ? home : withContent(home, content),
            change: { words: `added ${names}`, storey: null, ids: [] },
          };
    },
  ),
  "replace-reading": defineHomeChange(
    {
      description:
        "Puts a new reading of a plan in the place of the old one. The furniture stays, the paint and the chosen floors go.",
      input: z.strictObject({ picture: pictureSchema, reading: readFloorSchema }),
    },
    (home, { picture, reading }) => {
      const floor = home.floors.find((one) => isDrawnIn(one, picture));
      return floor
        ? {
            refusal: null,
            home: putReadingIn(home, picture, fromReadFloor(reading)),
            change: { words: "read the plan again", storey: floor.storey, ids: [] },
          }
        : refuse(`${reading.name} isn't in the home any more.`);
    },
  ),
};
