import { readFile } from "node:fs/promises";

import { GET as getFable, PATCH as patchFable } from "../app/api/fables/[id]/route.ts";
import { GET as listFables, POST } from "../app/api/fables/route.ts";
import { fableListReplySchema, fableSchema, savedFableReplySchema } from "../lib/fable.ts";
import type { Fable } from "../lib/fable.ts";
import { SAMPLE_IMAGE, samplePlan } from "../lib/sample.ts";

type Headers = Record<string, string>;
type Fields = Record<string, unknown>;
type Context = { params: Promise<{ id: string }> };

const ADDRESS = "http://localhost/api/fables";
export const settings = { units: "m", sun: { on: false, settings: null } };

export async function readSample(): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await readFile(`public${SAMPLE_IMAGE.src}`));
}

export async function post(headers: Headers, fields: Fields = {}, file?: File | null): Promise<Response> {
  const body = new FormData();
  const { width, height } = SAMPLE_IMAGE;
  const all: Fields = { title: "Flat", plan: samplePlan, settings, width, height, ...fields };
  for (const [name, value] of Object.entries(all)) {
    body.set(name, typeof value === "string" ? value : JSON.stringify(value));
  }
  const picture = file === undefined ? new File([await readSample()], "plan.png", { type: "image/png" }) : file;
  if (picture) {
    body.set("picture", picture);
  }
  return POST(new Request(ADDRESS, { method: "POST", body, headers }));
}

export async function save(headers: Headers, fields: Fields = {}): Promise<string> {
  const response = await post(headers, fields);
  return savedFableReplySchema.parse(await response.json()).id;
}

export function read(headers: Headers): Request {
  return new Request(ADDRESS, { headers });
}

export function withId(id: string): Context {
  return { params: Promise.resolve({ id }) };
}

export async function change(headers: Headers, id: string, body: object): Promise<Response> {
  return patchFable(new Request(ADDRESS, { method: "PATCH", body: JSON.stringify(body), headers }), withId(id));
}

export async function titles(headers: Headers): Promise<string[]> {
  const response = await listFables(read(headers));
  const { fables } = fableListReplySchema.parse(await response.json());
  return fables.map(({ title }) => title);
}

export async function open(headers: Headers, id: string): Promise<Fable> {
  const response = await getFable(read(headers), withId(id));
  return fableSchema.parse(await response.json());
}
