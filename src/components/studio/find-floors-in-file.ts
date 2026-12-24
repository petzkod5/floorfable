import type { Floor, FoundHome } from "../../lib/floors.ts";
import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import { itemAt } from "../../lib/item-at.ts";
import { requestFloors } from "./api.ts";
import type { Reader } from "./api.ts";
import { openDocument } from "./document.ts";
import type { OpenDocument } from "./document.ts";

export type CutFloor = { name: string; storey: number; picture: Blob };
type FloorSearch = { isPdf: boolean; floors: CutFloor[]; roof: RoofPlan | null; note: string | null };

export async function findFloorsInFile(file: File, reader: Reader): Promise<FloorSearch> {
  const { signal } = reader;
  const opened = await openDocument(file);
  try {
    signal.throwIfAborted();
    const overviews = await Array.fromAsync(opened.pages, async (page) => page.overview());
    const found = await searchPages(opened, overviews, reader);
    const floors = await cutOut(opened, found.floors);
    signal.throwIfAborted();
    return { isPdf: opened.isPdf, floors, roof: found.roof, note: describeSkippedPages(opened) };
  } finally {
    opened.close();
  }
}

async function searchPages({ isPdf }: OpenDocument, overviews: Blob[], reader: Reader): Promise<FoundHome> {
  try {
    return await requestFloors(overviews, reader);
  } catch (error) {
    const canBeReadWhole = !isPdf && !reader.signal.aborted;
    if (canBeReadWhole) {
      return { floors: [], roof: null };
    }
    throw error;
  }
}

async function cutOut({ isPdf, pages }: OpenDocument, found: Floor[]): Promise<CutFloor[]> {
  if (!isPdf && found.length <= 1) {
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
