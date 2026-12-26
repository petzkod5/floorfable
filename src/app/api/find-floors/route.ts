import { z } from "zod";

import type { FindFloorsReply } from "../../../lib/api-replies.ts";
import { foundHomeSchema, hasFloors, MAX_PAGES } from "../../../lib/floors.ts";
import type { FoundHome } from "../../../lib/floors.ts";
import { runInBackground } from "../../../server/background.ts";
import { describeCost } from "../../../server/claude-cost.ts";
import type { Asker } from "../../../server/claude.ts";
import { explainFailure } from "../../../server/explain-failure.ts";
import { failFull } from "../../../server/fable-replies.ts";
import { hasRoomToRead } from "../../../server/fables.ts";
import { FINDER, findFloors, floorsKey } from "../../../server/find-floors.ts";
import type { PreparedImage } from "../../../server/image.ts";
import { preparePages } from "../../../server/open-uploads.ts";
import { deleteUploads } from "../../../server/pictures.ts";
import { askerOf, readJson, requireUserOnThisSite } from "../../../server/requests.ts";
import { findReading, saveReading } from "../../../server/saved-readings.ts";

export const runtime = "nodejs";
export const maxDuration = 120;

const MOST_BYTES = 10_000;
const wantedSchema = z.object({
  pages: z
    .array(z.uuid())
    .min(1, "Choose a floor plan to upload.")
    .max(MAX_PAGES, `Only ${MAX_PAGES} pages can be searched at a time.`),
});

export async function POST(request: Request): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const wanted = await readJson(request, wantedSchema, MOST_BYTES);
  if (wanted instanceof Response) {
    return wanted;
  }

  try {
    if (!(await hasRoomToRead(user.id, null))) {
      return failFull();
    }
    const pages = await preparePages(wanted.pages, { user, signal: request.signal });
    return Response.json((await findOnce(pages, askerOf(request))) satisfies FindFloorsReply);
  } catch (error) {
    return explainFailure(request, error);
  } finally {
    runInBackground(async () => deleteUploads(user.id, wanted.pages));
  }
}

async function findOnce(pages: PreparedImage[], asker: Asker): Promise<FoundHome> {
  const key = floorsKey(pages);
  const saved = await findReading(key, foundHomeSchema);
  if (saved && hasFloors(saved)) {
    console.info("Used a saved list of floors: $0");
    return saved;
  }
  const { floors, roof, ...cost } = await findFloors(pages, asker);
  console.info(`Looked for floors with ${describeCost(FINDER, cost)}`);
  const found = { floors, roof };
  if (hasFloors(found)) {
    await saveReading(key, found);
  }
  return found;
}
