import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { itemAt } from "../../../lib/item-at.ts";
import { upload } from "../../../test/pictures.ts";
import { tempReaders } from "../../../test/readers.ts";
import { floorsOf, startSearch, tasksOf, uploadDrawings } from "../../../test/readings.ts";
import { work } from "../../../test/worker.ts";

const { claude, me } = tempReaders();

const drawing = { create: { width: 400, height: 400, channels: 3 as const, background: "#000" } };
const roof = { shape: "gable", small_gable_rise: 12, rise: 8, seen_from_front: "shingles" };
const wholeFloor = { name: "Main level", storey: 0, page: 1, box: [8, 8, 408, 408] };

async function uploadPage(): Promise<string> {
  const picture = await sharp({ create: { width: 1000, height: 800, channels: 3, background: "#fff" } })
    .composite([{ input: drawing, left: 400, top: 200 }])
    .png()
    .toBuffer();
  return upload(me, new Uint8Array(picture));
}

async function search(pages: number, floors: object[], shownRoof: object = roof) {
  const found = floors.map((floor) => ({ ...wholeFloor, ...floor }));
  claude.reply = { text: JSON.stringify({ floors: found, roof: shownRoof }) };
  const uploads = await Promise.all(Array.from({ length: pages }, async () => uploadPage()));
  const id = await startSearch(me, uploads);
  await work();
  return floorsOf(me, id);
}

describe("searching a document for floors", () => {
  it("finds each floor's place on the whole page, though blank borders weren't sent", async () => {
    const { floors } = await search(2, [{ name: " MAIN LEVEL ", page: 2 }]);
    const { name, page, box } = itemAt(floors, 0);
    const { left, top, right, bottom } = box;
    const sent = itemAt(claude.requests, 0);
    const { content } = itemAt(sent.messages, 0);

    expect([name, page, floors.length]).toStrictEqual(["Main level", 1, 1]);
    expect([left, top, right, bottom].map((edge) => Number(edge.toFixed(3)))).toStrictEqual([
      0.385, 0.235, 0.815, 0.765,
    ]);
    expect(sent.model).toBe("claude-haiku-5-5");
    expect(content.map(({ type }) => type)).toStrictEqual(["text", "image", "text", "image", "text"]);
    expect(content[2]?.text).toBe("Page 2, 416 by 416 pixels:");
  });

  it("drops boxes that make no sense", async () => {
    const { floors } = await search(1, [
      { name: "Wrong page", page: 7 },
      { name: "Missing number", box: [8, 8, 408] },
      { name: "Backwards", box: [408, 408, 8, 8] },
      { name: "Speck", box: [8, 8, 20, 20] },
      { name: "" },
    ]);

    expect(floors.map(({ name }) => name)).toStrictEqual(["Floor plan"]);
  });

  it("keeps the full drawing of each storey, not the small copy on a cover sheet", async () => {
    const { floors } = await search(2, [
      { name: "1,212 S.F.", storey: -1, box: [8, 8, 108, 108] },
      { name: "BASEMENT PLAN", storey: -1, page: 2 },
      { name: "FIRST FLOOR PLAN", box: [8, 200, 408, 408] },
    ]);

    expect(floors).toMatchObject([
      { name: "Basement", storey: -1, page: 1 },
      { name: "First floor", storey: 0 },
    ]);
  });

  it.each([
    [roof, { shape: "gable", pitch: 8, ridge: "across" }],
    [
      { shape: "hip", small_gable_rise: 0, rise: 0, seen_from_front: "unknown" },
      { shape: "hip", pitch: 6, ridge: null },
    ],
    [{ shape: "unknown", small_gable_rise: 0, rise: 0, seen_from_front: "unknown" }, null],
  ])("reads the roof %o", async (shown, expected) => {
    await expect(search(1, [{}], shown)).resolves.toMatchObject({ roof: expected });
  });

  it("asks nothing about a picture that has too many dots", async () => {
    const huge = sharp({ create: { width: 9000, height: 6000, channels: 3, background: "#fff" } });
    const picture = await huge.png({ compressionLevel: 1 }).toBuffer();
    const pages = [...(await uploadDrawings(me, 310)), await upload(me, new Uint8Array(picture))];
    const id = await startSearch(me, pages);
    await work();

    await expect(tasksOf(me, id)).resolves.toStrictEqual(["unreadable-picture"]);
    expect(claude.requests).toHaveLength(0);
  });
});
