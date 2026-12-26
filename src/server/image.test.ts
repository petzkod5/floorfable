import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { fitForClaude, prepareImage } from "./image.ts";

const file = (bytes: Uint8Array) => new Blob([new Uint8Array(bytes)]);
const blank = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#fff" } });

describe("fitForClaude", () => {
  it.each([
    [4000, 3000],
    [8000, 900],
  ])("shrinks %i x %i to fit, keeping its shape", (width, height) => {
    const size = fitForClaude({ width, height });
    const [across, down] = [Math.ceil(size.width / 28), Math.ceil(size.height / 28)];

    expect(across * down).toBeLessThanOrEqual(4784);
    expect(Math.max(across, down) * 28).toBeLessThanOrEqual(2576);
    expect(size.width / size.height).toBeCloseTo(width / height, 1);
  });
});

describe("prepareImage", () => {
  it("finds the plan on a page that was taken sideways or mirrored", async () => {
    const page = await blank(900, 600)
      .composite([
        { input: { create: { width: 300, height: 200, channels: 3, background: "#000" } }, left: 500, top: 60 },
        { input: { create: { width: 90, height: 40, channels: 3, background: "#f00" } }, left: 480, top: 40 },
      ])
      .png()
      .toBuffer();
    const upright = await prepareImage(file(page));
    const turns = [
      { orientation: 2, mirrored: true, angle: 180 },
      { orientation: 3, mirrored: false, angle: 180 },
      { orientation: 4, mirrored: true, angle: 0 },
      { orientation: 5, mirrored: true, angle: 90 },
      { orientation: 6, mirrored: false, angle: 270 },
      { orientation: 7, mirrored: true, angle: 270 },
      { orientation: 8, mirrored: false, angle: 90 },
    ];
    const prepared = await Promise.all(
      turns.map(async ({ orientation, mirrored, angle }) => {
        const stored = sharp(page).flip(mirrored).rotate(angle).withMetadata({ orientation });
        return prepareImage(file(await stored.png().toBuffer()));
      }),
    );

    expect(upright.offset).toStrictEqual({ x: 473, y: 33 });
    expect(prepared).toStrictEqual(turns.map(() => upright));
  });

  it("cuts off blank borders and remembers where the plan was", async () => {
    const plan = await blank(400, 300)
      .composite([
        { input: { create: { width: 380, height: 280, channels: 3, background: "#000" } }, left: 10, top: 10 },
      ])
      .png()
      .toBuffer();
    const page = await blank(1000, 800)
      .composite([{ input: plan, left: 300, top: 200 }])
      .png()
      .toBuffer();
    const image = await prepareImage(file(page));

    expect(image.width).toBeLessThan(420);
    expect(image.full).toStrictEqual({ width: 1000, height: 800 });

    const seen = await sharp(Buffer.from(image.data, "base64"))
      .extract({ left: 310 - image.offset.x, top: 210 - image.offset.y, width: 1, height: 1 })
      .raw()
      .toBuffer();

    expect(seen[0]).toBe(0);

    const before = await sharp(Buffer.from(image.data, "base64"))
      .extract({ left: 309 - image.offset.x, top: 209 - image.offset.y, width: 1, height: 1 })
      .raw()
      .toBuffer();

    expect(before[0]).toBe(255);
  });

  it("keeps a faint outline that shows in one color only", async () => {
    const page = await blank(900, 600)
      .composite([
        { input: { create: { width: 700, height: 2, channels: 3, background: "#ffffe0" } }, left: 100, top: 30 },
        { input: { create: { width: 300, height: 200, channels: 3, background: "#000" } }, left: 300, top: 200 },
      ])
      .png()
      .toBuffer();
    const { offset, width } = await prepareImage(file(page));

    expect({ offset, width }).toStrictEqual({ offset: { x: 90, y: 19 }, width: 720 });
  });

  it("refuses files that aren't supported pictures", async () => {
    await expect(prepareImage(new Blob(["not a picture"]))).rejects.toThrow("JPG, PNG, WebP or GIF");
  });
});
