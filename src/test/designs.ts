import { DELETE as leaveDesign, GET as readDesign } from "../app/api/designs/[id]/route.ts";
import { POST as startDesign } from "../app/api/designs/route.ts";
import { GET as readTaste, PUT as saveTaste } from "../app/api/fables/[id]/taste/route.ts";
import { designStateSchema } from "../lib/design/design.ts";
import type { DesignState } from "../lib/design/design.ts";
import { NO_ANSWERS, tasteProfileSchema } from "../lib/design/taste.ts";
import type { TasteProfile } from "../lib/design/taste.ts";
import { takeDesign } from "../server/worker/design/take-design.ts";
import { workOnDesign } from "../server/worker/design/work-on-design.ts";
import { withId } from "./fables.ts";
import type { Visitor } from "./people.ts";

const ADDRESS = "http://localhost/api/designs";

export async function answer(person: Visitor, fable: string, answers: object, designedWith?: object): Promise<number> {
  const profile = { answers: { ...NO_ANSWERS, ...answers }, designedWith: designedWith ?? null };
  const request = new Request(ADDRESS, { method: "PUT", headers: person, body: JSON.stringify(profile) });
  const { status } = await saveTaste(request, withId(fable));
  return status;
}

export async function tasteOf(person: Visitor, fable: string): Promise<TasteProfile | number> {
  const response = await readTaste(new Request(ADDRESS, { headers: person }), withId(fable));
  return response.ok ? tasteProfileSchema.parse(await response.json()) : response.status;
}

export async function askForDesign(person: Visitor, fable: string, more: object = {}): Promise<Response> {
  const design = { id: crypto.randomUUID(), fable, room: null, startOver: false, ...more };
  return startDesign(new Request(ADDRESS, { method: "POST", headers: person, body: JSON.stringify(design) }));
}

export async function designState(person: Visitor, id: string): Promise<DesignState | number> {
  const response = await readDesign(new Request(ADDRESS, { headers: person }), withId(id));
  return response.ok ? designStateSchema.parse(await response.json()) : response.status;
}

export async function leave(person: Visitor, id: string): Promise<number> {
  const request = new Request(ADDRESS, { method: "DELETE", headers: person });
  const { status } = await leaveDesign(request, withId(id));
  return status;
}

export async function designNext(): Promise<void> {
  const taken = await takeDesign(1);
  if (taken) {
    await workOnDesign(taken);
  }
}

export async function makeDesignFor(person: Visitor, fable: string, more?: object): Promise<DesignState | number> {
  const id = crypto.randomUUID();
  await askForDesign(person, fable, { ...more, id });
  await designNext();
  return designState(person, id);
}
