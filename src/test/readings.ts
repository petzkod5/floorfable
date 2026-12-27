import sharp from "sharp";

import { GET as readAnswer } from "../app/api/readings/[id]/answers/[position]/route.ts";
import { DELETE as cancelReading, GET as readState } from "../app/api/readings/[id]/route.ts";
import { POST as retry } from "../app/api/readings/[id]/tries/route.ts";
import { GET as listWaiting, POST as startReading } from "../app/api/readings/route.ts";
import { errorReplySchema, findFloorsReplySchema, readPlanReplySchema } from "../lib/api-replies.ts";
import type { FindFloorsReply, ReadPlanReply } from "../lib/api-replies.ts";
import { readingStateSchema, waitingHomesReplySchema } from "../lib/readings.ts";
import type { FailedTry, NewHome, ReadingState, WaitingHome } from "../lib/readings.ts";
import { currentDatabase } from "../server/current-database.ts";
import { withId } from "./fables.ts";
import type { fakeClaude } from "./fake-claude.ts";
import { upload } from "./pictures.ts";
import { savedUses } from "./usage.ts";

type Headers = Record<string, string>;

const MARGINS = 14;
const ADDRESS = "http://localhost/api/readings";

export async function drawing(width: number): Promise<Uint8Array<ArrayBuffer>> {
  const drawn = { create: { width, height: 200, channels: 3 as const, background: "#000" } };
  const page = sharp({ create: { width: width + 100, height: 300, channels: 3, background: "#fff" } });
  return new Uint8Array(
    await page
      .composite([{ input: drawn, left: 50, top: 50 }])
      .png()
      .toBuffer(),
  );
}

export async function uploadDrawings(headers: Headers, ...widths: number[]): Promise<string[]> {
  return Promise.all(widths.map(async (width) => upload(headers, await drawing(width))));
}

export function widthsAsked({ requests }: ReturnType<typeof fakeClaude>): number[] {
  return requests.map(({ messages }) => {
    const words = messages[0]?.content[1]?.text ?? "";
    return Number(/(?<width>\d+) by/u.exec(words)?.groups?.["width"]) - MARGINS;
  });
}

export async function forgetReadings(): Promise<void> {
  const database = currentDatabase();
  await database.deleteFrom("fables").execute();
  await database.deleteFrom("readings").execute();
  await database.deleteFrom("questions").execute();
  await database.deleteFrom("answers").execute();
  await database.deleteFrom("claude_calls").execute();
  await database.deleteFrom("pictures").execute();
}

export async function start(headers: Headers, reading: object): Promise<Response> {
  return startReading(new Request(ADDRESS, { method: "POST", headers, body: JSON.stringify(reading) }));
}

export function homeOf(pictures: string[], more: Partial<NewHome> = {}): NewHome {
  const floors = pictures.map((picture, storey) => ({ name: `Floor ${storey}`, storey, picture }));
  const usual = { title: "Flat", roof: null, fable: crypto.randomUUID(), again: false };
  return { kind: "home", id: crypto.randomUUID(), ...usual, floors, ...more };
}

export async function startHome(headers: Headers, pictures: string[], more?: Partial<NewHome>): Promise<string> {
  const reading = homeOf(pictures, more);
  await startWell(headers, reading);
  return reading.id;
}

export async function startSearch(headers: Headers, pages: string[]): Promise<string> {
  const id = crypto.randomUUID();
  await startWell(headers, { kind: "search", id, pages });
  return id;
}

async function startWell(headers: Headers, reading: object): Promise<void> {
  const response = await start(headers, reading);
  readingStateSchema.parse(await response.json());
}

export async function look(headers: Headers, id: string): Promise<Response> {
  return readState(new Request(`${ADDRESS}/${id}`, { headers }), withId(id));
}

export async function stateOf(headers: Headers, id: string): Promise<ReadingState> {
  const response = await look(headers, id);
  return readingStateSchema.parse(await response.json());
}

export async function tasksOf(headers: Headers, id: string): Promise<string[]> {
  const { tasks } = await stateOf(headers, id);
  return tasks.map(({ state, problem }) => problem ?? state);
}

export async function waitingHomes(headers: Headers): Promise<WaitingHome[]> {
  const response = await listWaiting(new Request(ADDRESS, { headers }));
  return waitingHomesReplySchema.parse(await response.json()).homes;
}

export async function tryAgain(headers: Headers, id: string, ...tries: FailedTry[]): Promise<number> {
  const request = new Request(`${ADDRESS}/${id}/tries`, { method: "POST", headers, body: JSON.stringify({ tries }) });
  const { status } = await retry(request, withId(id));
  return status;
}

export async function cancel(headers: Headers, id: string): Promise<number> {
  const { status } = await cancelReading(new Request(`${ADDRESS}/${id}`, { method: "DELETE", headers }), withId(id));
  return status;
}

export async function openAnswer(headers: Headers, id: string, position: number | string = 0): Promise<Response> {
  const params = Promise.resolve({ id, position: String(position) });
  return readAnswer(new Request(`${ADDRESS}/${id}/answers/${position}`, { headers }), { params });
}

export async function planOf(headers: Headers, id: string, position = 0): Promise<ReadPlanReply> {
  const response = await openAnswer(headers, id, position);
  return readPlanReplySchema.parse(await response.json());
}

export async function floorsOf(headers: Headers, id: string): Promise<FindFloorsReply> {
  const response = await openAnswer(headers, id);
  return findFloorsReplySchema.parse(await response.json());
}

export async function explain(response: Response): Promise<{ status: number; error: string }> {
  const { error } = errorReplySchema.parse(await response.json());
  return { status: response.status, error };
}

export async function endsOf(...readings: string[]): Promise<string[]> {
  const uses = await savedUses();
  return uses.flatMap(({ what }) => {
    if (what.name !== "reading-ended" || !readings.includes(what.reading)) {
      return [];
    }
    const { result, whichAnswer, problem, neededSecondLook } = what;
    return [[result, whichAnswer, problem, neededSecondLook && "second look"].filter(Boolean).join(", ")];
  });
}
