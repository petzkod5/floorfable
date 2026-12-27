import { POST as goOnWith } from "../app/api/assistant/[id]/go-on/route.ts";
import { POST as takeResults } from "../app/api/assistant/[id]/results/route.ts";
import { GET as readMessage } from "../app/api/assistant/[id]/route.ts";
import { POST as stopMessage } from "../app/api/assistant/[id]/stop/route.ts";
import { POST as startMessage } from "../app/api/assistant/route.ts";
import { GET as readConversation } from "../app/api/fables/[id]/conversation/route.ts";
import { conversationReplySchema, messageReplySchema } from "../lib/assistant/conversation.ts";
import type { Message, Step } from "../lib/assistant/conversation.ts";
import { withId } from "./fables.ts";

type Headers = Record<string, string>;

const ADDRESS = "http://localhost/api/assistant";
const NEVER_ASKED = {
  round: 1,
  results: [{ id: "x", step: { outcome: "done", words: "x" }, answer: "x", picture: null }],
};

function posted(headers: Headers, body: object): Request {
  return new Request(ADDRESS, { method: "POST", headers, body: JSON.stringify(body) });
}

export async function post(headers: Headers, fable: string, more: object = {}): Promise<Response> {
  const message = { id: crypto.randomUUID(), fable, words: "Put a desk under the window", home: "{}", ...more };
  return startMessage(posted(headers, message));
}

export async function write(headers: Headers, fable: string, words?: string): Promise<string> {
  const id = crypto.randomUUID();
  await post(headers, fable, { id, ...(words !== undefined && { words }) });
  return id;
}

export async function messageOf(headers: Headers, id: string): Promise<Message> {
  const response = await readMessage(new Request(ADDRESS, { headers }), withId(id));
  const { message } = messageReplySchema.parse(await response.json());
  return message;
}

export async function report(headers: Headers, id: string, more: object = {}): Promise<number> {
  const { round, wanted } = await messageOf(headers, id);
  const step: Step = { outcome: "done", words: "added a desk" };
  const results = wanted.map((one) => ({ id: one.id, step, answer: "Done.", picture: null, ...more }));
  const { status } = await takeResults(posted(headers, { round, results }), withId(id));
  return status;
}

export async function reportAs(headers: Headers, id: string, body: object): Promise<number> {
  const { status } = await takeResults(posted(headers, body), withId(id));
  return status;
}

export async function stop(headers: Headers, id: string): Promise<number> {
  const { status } = await stopMessage(posted(headers, { round: 0, steps: [] }), withId(id));
  return status;
}

export async function goOn(headers: Headers, id: string): Promise<number> {
  const { status } = await goOnWith(posted(headers, {}), withId(id));
  return status;
}

export async function conversationOf(headers: Headers, fable: string): Promise<Message[]> {
  const response = await readConversation(new Request(ADDRESS, { headers }), withId(fable));
  return conversationReplySchema.parse(await response.json()).messages;
}

export async function tryEverythingWith(headers: Headers, fable: string, id: string): Promise<(number | Message[])[]> {
  const { status: read } = await readMessage(new Request(ADDRESS, { headers }), withId(id));
  const { status: started } = await post(headers, fable);
  const reported = await reportAs(headers, id, NEVER_ASKED);
  const stopped = await stop(headers, id);
  const wentOn = await goOn(headers, id);
  return [read, started, reported, stopped, wentOn, await conversationOf(headers, fable)];
}
