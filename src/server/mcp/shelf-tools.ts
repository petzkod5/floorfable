import { z } from "zod";

import { fableTitleSchema, MAX_FABLES, newFableSchema } from "../../lib/fable.ts";
import type { WholeFable } from "../../lib/fable.ts";
import { titleOfCopy } from "../../lib/home/changes.ts";
import { createSampleHome } from "../../lib/home/home.ts";
import { toStoredHome } from "../../lib/home/stored-home.ts";
import { getFable, listFables } from "../fables.ts";
import { createFable } from "../save-fable.ts";
import { deleteOwn } from "./delete-own.ts";
import { fableInput, refuseMissing, refuseSave, revisionInput } from "./own-fable.ts";
import { answerCall, defineTool } from "./tool.ts";
import type { Caller, Tool } from "./tool.ts";

const USUAL_SETTINGS = { units: "ft", sun: { on: false, settings: null } } as const;

export const SHELF_TOOLS: Tool[] = [
  defineTool(
    {
      name: "list-fables",
      description:
        "Lists the person's Fables: homes they saved, each with an id and a name. Use an id with the other tools.",
      kind: "look",
      input: z.strictObject({}),
    },
    async ({ user }) => {
      const fables = await listFables(user.id);
      return answerCall({
        fables: fables.map(({ id, title, updatedAt }) => ({ id, title, changedAt: new Date(updatedAt).toISOString() })),
        roomForMore: MAX_FABLES - fables.length,
      });
    },
  ),
  defineTool(
    {
      name: "start-fable",
      description:
        "Starts a new Fable from the sample house, which has a basement and two floors. A person's own plan can only be uploaded in the studio.",
      kind: "change",
      input: z.strictObject({ title: fableTitleSchema }),
    },
    async (caller, { title }) =>
      addFable(caller, {
        ...toStoredHome(createSampleHome()),
        title,
        settings: { ...USUAL_SETTINGS, paint: [], flooring: [] },
      }),
  ),
  defineTool(
    {
      name: "duplicate-fable",
      description: "Makes a copy of a Fable, for example to try something without touching the original.",
      kind: "change",
      input: z.strictObject({ fable: fableInput }),
    },
    async (caller, { fable: id }) => {
      const fable = await getFable(caller.user.id, id);
      if (!fable) {
        return refuseMissing();
      }
      const taken = await listFables(caller.user.id);
      const title = titleOfCopy(
        fable.title,
        taken.map((one) => one.title),
      );
      return addFable(caller, { ...fable, title });
    },
  ),
  defineTool(
    {
      name: "delete-fable",
      description: "Deletes a Fable for good. This can't be undone, so ask the person first.",
      kind: "change",
      marks: { isDestructive: true },
      input: z.strictObject({ fable: fableInput, revision: revisionInput }),
    },
    deleteOwn,
  ),
];

async function addFable({ user }: Caller, fable: WholeFable): ReturnType<Tool["run"]> {
  const stamp = { id: crypto.randomUUID(), saveId: crypto.randomUUID() };
  const added = newFableSchema.parse({ ...fable, ...stamp });
  const saved = await createFable(user, added);
  return typeof saved === "string"
    ? refuseSave(saved)
    : answerCall({ fable: saved.id, revision: saved.revision, title: added.title });
}
