import sharp from "sharp";

import { PUT as replaceFable } from "../app/api/fables/[id]/route.ts";
import type { FableHouse } from "../lib/fable.ts";
import { itemAt } from "../lib/item-at.ts";
import { SAMPLE_FLOORS, SAMPLE_ROOF } from "../lib/sample-house.ts";
import { revisionOf, settings, withId } from "./fables.ts";

type Headers = Record<string, string>;
type Fields = Record<string, unknown>;

export const mainFloor = itemAt(SAMPLE_FLOORS, 1);
export const house: FableHouse = {
  name: mainFloor.name,
  storey: mainFloor.storey,
  roof: SAMPLE_ROOF,
  otherFloors: [itemAt(SAMPLE_FLOORS, 0), itemAt(SAMPLE_FLOORS, 2)].map(({ name, storey, raw, width, height }) => ({
    name,
    storey,
    plan: raw,
    arrangement: null,
    width,
    height,
  })),
};

export async function dot(background: string): Promise<Uint8Array<ArrayBuffer>> {
  const picture = await sharp({ create: { width: 20, height: 20, channels: 3, background } })
    .png()
    .toBuffer();
  return new Uint8Array(picture);
}

export async function threeDots(): Promise<Uint8Array<ArrayBuffer>[]> {
  return Promise.all(["#f00", "#0f0", "#00f"].map(async (color) => dot(color)));
}

export async function put(
  headers: Headers,
  id: string,
  pictures: Uint8Array<ArrayBuffer>[],
  changes: Fields = {},
): Promise<Response> {
  const { raw, width, height } = mainFloor;
  const body = new FormData();
  const stamp = { revision: await revisionOf(id), saveId: crypto.randomUUID() };
  const fields: Fields = { title: "House", plan: raw, house, settings, width, height, ...stamp, ...changes };
  for (const [name, value] of Object.entries(fields)) {
    body.set(name, typeof value === "string" ? value : JSON.stringify(value));
  }
  for (const picture of pictures) {
    body.append("picture", new File([picture], "floor.png"));
  }
  return replaceFable(new Request("http://localhost/api/fables", { method: "PUT", body, headers }), withId(id));
}
