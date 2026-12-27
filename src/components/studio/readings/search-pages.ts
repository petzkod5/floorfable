import type { FoundHome } from "../../../lib/floors.ts";
import { followReading } from "./follow-reading.ts";
import type { Reader } from "./follow-reading.ts";
import { ReadingError } from "./reading-error.ts";
import { requestFoundHome } from "./readings-api.ts";
import { withUploads } from "./uploads.ts";

export async function searchPages(pages: Blob[], reader: Reader): Promise<FoundHome> {
  const id = crypto.randomUUID();
  let found: FoundHome = { floors: [], roof: null };
  await withUploads(pages, reader, async (ids) =>
    followReading({ kind: "search", id, pages: ids }, reader, async ({ problem }) => {
      if (problem !== null) {
        throw new ReadingError(problem);
      }
      found = await requestFoundHome(id, reader);
    }),
  );
  return found;
}
