import type { Floor, FoundHome } from "../../lib/floors.ts";
import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import { itemAt } from "../../lib/item-at.ts";
import { openDocument } from "./document.ts";
import type { OpenDocument } from "./document.ts";
import type { Reader } from "./readings/follow-reading.ts";
import { ReadingError } from "./readings/reading-error.ts";
import { searchPages } from "./readings/search-pages.ts";

export type CutFloor = { name: string; storey: number; picture: Blob };
type FloorSearch = { picture: Blob | null; floors: CutFloor[]; roof: RoofPlan | null; note: string | null };

export async function findFloorsInFile(file: File, reader: Reader): Promise<FloorSearch> {
  const { signal } = reader;
  const opened = await openDocument(file);
  try {
    signal.throwIfAborted();
    const overviews = await Array.fromAsync(opened.pages, async (page) => page.overview());
    const found = await search(opened, overviews, reader);
    const floors = await cutOut(opened, found.floors);
    signal.throwIfAborted();
    return { picture: opened.picture, floors, roof: found.roof, note: describeSkippedPages(opened) };
  } finally {
    opened.close();
  }
}

async function search({ picture }: OpenDocument, pages: Blob[], reader: Reader): Promise<FoundHome> {
  try {
    return await searchPages(pages, reader);
  } catch (error) {
    if (picture !== null && error instanceof ReadingError && error.isAboutThePicture) {
      return { floors: [], roof: null };
    }
    throw error;
  }
}

async function cutOut({ picture, pages }: OpenDocument, found: Floor[]): Promise<CutFloor[]> {
  if (picture && found.length <= 1) {
    return [];
  }
  return Array.fromAsync(found, async ({ name, storey, page, box }) => ({
    name,
    storey,
    picture: await itemAt(pages, page).cut(box),
  }));
}

function describeSkippedPages({ pages, pageCount }: OpenDocument): string | null {
  return pages.length < pageCount ? `Only the first ${pages.length} of ${pageCount} pages were searched.` : null;
}
