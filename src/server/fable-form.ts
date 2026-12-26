import type { z } from "zod";

import { changedFableSchema, MAX_FLOORS } from "../lib/fable.ts";
import type { ChangedFable, WholeFable } from "../lib/fable.ts";
import type { RawPlan } from "../lib/plan/schema.ts";
import { fail, readJson, TOO_MUCH } from "./requests.ts";

const MAX_PLAN_LENGTH = 300_000;
const MAX_ARRANGEMENT_LENGTH = 1_000_000;
const MAX_FABLE_BYTES = (MAX_PLAN_LENGTH + MAX_ARRANGEMENT_LENGTH) * MAX_FLOORS;

export async function readChanges(request: Request): Promise<ChangedFable | Response> {
  return readSave(request, changedFableSchema, ({ changes }) =>
    (changes.floors ?? []).flatMap(({ plan }) => plan ?? []),
  );
}

export async function readFable<Fable extends WholeFable>(
  request: Request,
  schema: z.ZodType<Fable>,
): Promise<Fable | Response> {
  return readSave(request, schema, ({ plan, house }) => [
    plan,
    ...(house?.otherFloors ?? []).map((floor) => floor.plan),
  ]);
}

async function readSave<Save extends object>(
  request: Request,
  schema: z.ZodType<Save>,
  plansIn: (save: Save) => RawPlan[],
): Promise<Save | Response> {
  const save = await readJson(request, schema, MAX_FABLE_BYTES);
  if (save instanceof Response) {
    return save;
  }
  return plansIn(save).some((plan) => JSON.stringify(plan).length > MAX_PLAN_LENGTH) ? fail(413, TOO_MUCH) : save;
}
