import { PATCH as changeFable } from "../app/api/fables/[id]/route.ts";
import { POST as readPlan } from "../app/api/read-plan/route.ts";
import { readSample, withId } from "./fables.ts";
import { fakeClaude } from "./fake-claude.ts";
import { fakeStorage } from "./fake-storage.ts";
import { upload } from "./pictures.ts";
import { slowBody } from "./slow-body.ts";

type HeldRequest = { finish: () => Promise<number> };
type Visitor = { cookie: string };

export function offerReadings(): ReturnType<typeof fakeClaude> {
  fakeStorage();
  return fakeClaude();
}

export async function holdSave({ cookie }: Visitor, id: string): Promise<HeldRequest> {
  const changes = { revision: 1, saveId: crypto.randomUUID(), changes: { title: "Back again" } };
  return hold(JSON.stringify(changes), async (body) =>
    changeFable(requestWith({ method: "PATCH", headers: { cookie }, body }), withId(id)),
  );
}

export async function holdReading({ cookie }: Visitor): Promise<HeldRequest> {
  const headers = { cookie };
  const question = { picture: await upload(headers, await readSample()), fable: null, again: false };
  return hold(JSON.stringify(question), async (body) => readPlan(requestWith({ method: "POST", headers, body })));
}

async function hold(content: BodyInit, send: (body: ReadableStream) => Promise<Response>): Promise<HeldRequest> {
  const { body, reading, arrive } = slowBody(content);
  const answer = send(body);
  await reading;
  return {
    finish: async () => {
      arrive();
      const { status } = await answer;
      return status;
    },
  };
}

function requestWith(init: RequestInit): Request {
  const slow = { ...init, duplex: "half" };
  return new Request("http://localhost/api", slow);
}
