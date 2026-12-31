import type { CallToolResult } from "@modelcontextprotocol/server";
import { z } from "zod";

import { findLevel } from "../../lib/actions/find.ts";
import { floorInput } from "../../lib/actions/inputs.ts";
import { changeHome } from "../../lib/actions/perform.ts";
import { MAX_FLOOR_NAME } from "../../lib/fable.ts";
import { itemAt } from "../../lib/item-at.ts";
import { UnusablePlanError } from "../../lib/plan/build.ts";
import { cancelReading } from "../readings/cancel-reading.ts";
import { changeOwn, fableInput, openOwn, refuseMissing, revisionInput } from "./own-fable.ts";
import { checkReading, findReadPlan, readAgain, readingInput, refuseReading } from "./own-reading.ts";
import { defineTool, refuseCall } from "./tool.ts";
import type { Caller, Tool } from "./tool.ts";

const SAMPLE_PLAN =
  "This floor comes from the sample house or was drawn here. Only a plan that the person uploaded can be read again.";
const OTHER_PLAN = "That reading is of another plan than those in this Fable. Nothing was saved.";

type Wanted = { fable: string; revision: number; reading: string };

export const READING_TOOLS: Tool[] = [
  defineTool(
    {
      name: "read-plan-again",
      description:
        "Has Claude read the uploaded plan of one floor again, more carefully. Use it only if walls, rooms or doors of the home are wrong. It costs money, and the new reading replaces rooms that were changed since. It takes minutes and changes nothing by itself: follow it with check-reading, then put it in with use-reading.",
      kind: "change",
      marks: { costsMoney: true, asksOthers: true },
      input: z.strictObject({ fable: fableInput, floor: floorInput }),
    },
    async (caller, { fable, floor: storey }) => startAgain(caller, fable, storey),
  ),
  defineTool(
    {
      name: "check-reading",
      description: "Says how far a reading is that read-plan-again started. Wait half a minute between checks.",
      kind: "look",
      input: z.strictObject({ reading: readingInput }),
    },
    async (caller, { reading }) => checkReading(caller, reading),
  ),
  defineTool(
    {
      name: "use-reading",
      description:
        "Puts a finished reading of read-plan-again in the place of the old one. The furniture stays. The paint and the chosen floors of its rooms go, and so do the changes to its rooms, walls, doors and stairs.",
      kind: "change",
      marks: { isDestructive: true },
      input: z.strictObject({ fable: fableInput, revision: revisionInput, reading: readingInput }),
    },
    putReadingIn,
  ),
];

async function startAgain(caller: Caller, fable: string, storey: number): Promise<CallToolResult> {
  const own = await openOwn(caller, fable);
  if (!own) {
    return refuseMissing();
  }
  const { home } = own.opened;
  const found = findLevel(home, storey);
  if (found.refusal) {
    return refuseCall(found.refusal.message);
  }
  const { picture, name } = itemAt(home.floors, home.house.levels.indexOf(found.level));
  return "id" in picture
    ? readAgain(caller, home, { name: name.slice(0, MAX_FLOOR_NAME), storey, picture: picture.id })
    : refuseCall(SAMPLE_PLAN);
}

async function putReadingIn(caller: Caller, { reading: id, ...address }: Wanted): Promise<CallToolResult> {
  const read = await findReadPlan(caller, id);
  if (!read) {
    return refuseReading();
  }
  const { plan, picture } = read;
  const { width, height } = picture;
  const drawnIn = { id: picture.id };
  const reading = { name: "The new reading", storey: 0, picture: drawnIn, width, height, plan, arrangement: null };
  const result = await changeOwn(caller, address, ({ home, view }) => {
    try {
      const changed = changeHome(home, { name: "replace-reading", input: { picture: drawnIn, reading } });
      return changed.refusal
        ? { refusal: refuseCall(OTHER_PLAN) }
        : { refusal: null, opened: { home: changed.home, view }, done: [{ words: changed.change.words, ids: [] }] };
    } catch (error) {
      if (error instanceof UnusablePlanError) {
        return {
          refusal: refuseCall(`No home can be built from the new reading, so the old one stays. ${error.message}`),
        };
      }
      throw error;
    }
  });
  if (result.isError !== true) {
    await cancelReading(caller.user, id);
  }
  return result;
}
