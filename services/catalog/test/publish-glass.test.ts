import { expect, it } from "vitest";

import { itemAt } from "../src/item-at.ts";
import { openGlb } from "../src/models/shape/glb.ts";
import { makeBox } from "./support/make-box.ts";
import { ModelDesk, SOFA } from "./support/model-desk.ts";
import { createWorld } from "./support/world.ts";

const MARKS = [0b0011_0000, 0];

function pickWith(marks: number[]): Parameters<ModelDesk["choose"]>[0] {
  return { choice: "picked", quarterTurns: 0, glass: Buffer.from(marks).toString("base64") };
}

it("publishes what was marked as glass apart from the rest, and refuses marks for another shape", async () => {
  const world = await createWorld();
  const desk = new ModelDesk(world);
  await desk.open();
  await desk.makeDraft(makeBox(SOFA));
  await desk.choose(pickWith(MARKS.slice(1)));
  await desk.publish();
  expect(await desk.model()).toEqual({ status: "failed" });
  await desk.choose({ choice: "again" });
  await desk.makeDraft(makeBox(SOFA));
  await desk.choose(pickWith(MARKS));
  await desk.publish();
  const [shape = ""] = desk.publicFiles();
  const { description } = openGlb(world.storage.objects.get(shape)?.body ?? Buffer.alloc(0));
  const corners = itemAt(description.meshes, 0).primitives.map(({ indices }) => description.accessors[indices]?.count);
  expect(corners).toEqual([30, 6]);
});
