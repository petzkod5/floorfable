import type { FindFloorsReply } from "../../../lib/api-replies.ts";
import { foundHomeSchema, hasFloors, MAX_PAGES } from "../../../lib/floors.ts";
import type { FoundHome } from "../../../lib/floors.ts";
import { describeCost } from "../../../server/claude-cost.ts";
import type { Asker } from "../../../server/claude.ts";
import { failFull } from "../../../server/fable-replies.ts";
import { hasRoomToRead } from "../../../server/fables.ts";
import { FINDER, findFloors, floorsKey, PAGE_TILES } from "../../../server/find-floors.ts";
import { prepareImage } from "../../../server/image.ts";
import type { PreparedImage } from "../../../server/image.ts";
import { askerOf, explainFailure, fail, readUpload, requireUserOnThisSite } from "../../../server/requests.ts";
import { findReading, saveReading } from "../../../server/saved-readings.ts";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  if (!(await hasRoomToRead(user.id, null))) {
    return failFull();
  }
  const upload = await readUpload(request, "page");
  if (upload instanceof Response) {
    return upload;
  }
  if (upload.files.length > MAX_PAGES) {
    return fail(413, `Only ${MAX_PAGES} pages can be searched at a time.`);
  }

  try {
    const pages = await Promise.all(upload.files.map(async (file) => preparePage(file)));
    const found = await findOnce(pages, askerOf(request));
    return Response.json(found satisfies FindFloorsReply);
  } catch (error) {
    return explainFailure(request, error);
  }
}

async function preparePage(file: File): Promise<PreparedImage> {
  const bytes = await file.arrayBuffer();
  return prepareImage(new Uint8Array(bytes), PAGE_TILES);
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
