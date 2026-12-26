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
  otherFloors: [itemAt(SAMPLE_FLOORS, 0), itemAt(SAMPLE_FLOORS, 2)].map(
    ({ name, storey, raw, picture, width, height }) => ({
      name,
      storey,
      plan: raw,
      arrangement: null,
      picture,
      width,
      height,
    }),
  ),
};

export async function put(headers: Headers, id: string, changes: Fields = {}): Promise<Response> {
  const { raw, picture, width, height } = mainFloor;
  const drawing = { plan: raw, arrangement: null, picture, width, height };
  const stamp = { revision: await revisionOf(id), saveId: crypto.randomUUID() };
  const body = JSON.stringify({ title: "House", ...drawing, house, settings, ...stamp, ...changes });
  return replaceFable(new Request("http://localhost/api/fables", { method: "PUT", body, headers }), withId(id));
}
