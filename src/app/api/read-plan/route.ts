import { z } from "zod";

import type { ReadPlanReply } from "../../../lib/api-replies.ts";
import { canBeBuilt, looksWrong, pickBetter } from "../../../lib/plan/judge-reading.ts";
import { rawPlanSchema } from "../../../lib/plan/schema.ts";
import type { RawPlan } from "../../../lib/plan/schema.ts";
import { describeCost } from "../../../server/claude-cost.ts";
import type { Asker, Settings } from "../../../server/claude.ts";
import { explainFailure } from "../../../server/explain-failure.ts";
import { failFull } from "../../../server/fable-replies.ts";
import { hasRoomToRead } from "../../../server/fables.ts";
import type { PictureForClaude } from "../../../server/image.ts";
import { MayNotAskError } from "../../../server/may-not-ask-error.ts";
import { openKeptPicture } from "../../../server/open-uploads.ts";
import { FIRST_LOOK, readingKey, readPlan, SECOND_LOOK } from "../../../server/read-plan.ts";
import { askerOf, readJson, requireUserOnThisSite } from "../../../server/requests.ts";
import { findReading, saveReading } from "../../../server/saved-readings.ts";

export const runtime = "nodejs";
export const maxDuration = 300;

const MOST_BYTES = 10_000;
const wantedSchema = z.object({ picture: z.uuid(), fable: z.string().nullable(), again: z.boolean() });

export async function POST(request: Request): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const wanted = await readJson(request, wantedSchema, MOST_BYTES);
  if (wanted instanceof Response) {
    return wanted;
  }
  if (!(await hasRoomToRead(user.id, wanted.fable))) {
    return failFull();
  }

  try {
    const { signal } = request;
    const image = await openKeptPicture(wanted.picture, { user, signal });
    const { id, width, height } = image;
    const plan = wanted.again ? await readAgain(image, askerOf(request)) : await readOnce(image, askerOf(request));
    return Response.json({ plan, picture: { id, width, height } } satisfies ReadPlanReply);
  } catch (error) {
    return explainFailure(request, error);
  }
}

async function readAgain(image: PictureForClaude, asker: Asker): Promise<RawPlan> {
  const plan = await look(image, asker, SECOND_LOOK);
  await keepIfBetter(readingKey(image), plan);
  return plan;
}

async function readOnce(image: PictureForClaude, asker: Asker): Promise<RawPlan> {
  const key = readingKey(image);
  const saved = await findReading(key, rawPlanSchema);
  if (saved && canBeBuilt(saved)) {
    console.info("Used a saved reading: $0");
    return saved;
  }
  const firstPlan = await look(image, asker, FIRST_LOOK);
  const secondPlan = looksWrong(firstPlan) ? await lookAgain(image, asker) : firstPlan;
  if (!secondPlan) {
    return firstPlan;
  }
  const plan = pickBetter(secondPlan, firstPlan);
  await keepIfBetter(key, plan);
  return plan;
}

async function keepIfBetter(key: string, plan: RawPlan): Promise<void> {
  const saved = await findReading(key, rawPlanSchema);
  if (canBeBuilt(plan) && (!saved || pickBetter(plan, saved) === plan)) {
    await saveReading(key, plan);
  }
}

async function lookAgain(image: PictureForClaude, asker: Asker): Promise<RawPlan | null> {
  try {
    return await look(image, asker, SECOND_LOOK);
  } catch (error) {
    if (error instanceof MayNotAskError) {
      return null;
    }
    throw error;
  }
}

async function look(image: PictureForClaude, asker: Asker, settings: Settings): Promise<RawPlan> {
  const { plan, ...cost } = await readPlan(image, asker, settings);
  console.info(`Read a floor plan with ${describeCost(settings, cost)}`);
  return plan;
}
