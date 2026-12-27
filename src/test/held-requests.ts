import { PUT as changeBlock } from "../app/api/admin/people/blocked/route.ts";
import { PATCH as changeFable } from "../app/api/fables/[id]/route.ts";
import { POST as startReading } from "../app/api/readings/route.ts";
import { withId } from "./fables.ts";
import { fakeClaude } from "./fake-claude.ts";
import { fakeStorage } from "./fake-storage.ts";
import { homeOf, uploadDrawings } from "./readings.ts";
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
  const reading = homeOf(await uploadDrawings(headers, 310));
  return hold(JSON.stringify(reading), async (body) => startReading(requestWith({ method: "POST", headers, body })));
}

export async function holdBlock({ cookie }: Visitor, id: string): Promise<HeldRequest> {
  return hold(JSON.stringify({ id, isBlocked: true }), async (body) =>
    changeBlock(requestWith({ method: "PUT", headers: { cookie }, body })),
  );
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
